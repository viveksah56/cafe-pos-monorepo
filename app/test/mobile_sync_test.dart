import 'dart:convert';

import 'api_fixture.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_qr.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_billing_page.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_fiscal_preview.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_fiscal_page.dart';
import 'package:cafepos_mobile/features/billing/data/fiscal_service.dart';
import 'package:cafepos_mobile/features/billing/presentation/widgets/thermal_receipt.dart';
import 'package:cafepos_mobile/features/cash_register/presentation/mobile_daybook_page.dart';
import 'package:cafepos_mobile/features/outlets/presentation/outlets_page.dart';
import 'package:cafepos_mobile/features/payments/data/payment_checkout_service.dart';
import 'package:cafepos_mobile/features/payments/presentation/mobile_gateways_page.dart';
import 'package:cafepos_mobile/features/payments/presentation/widgets/mobile_khalti_checkout.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qr_flutter/qr_flutter.dart';

const outlet = 'outlet-patan-test';
const billSlug = 'bill-ticket-test';
const tenderSlug = 'tender-qr-test';

Future<CafeApi> signIn(
  Future<http.Response> Function(http.Request) handle,
  List<String> permissions,
) async {
  final api = CafeApi(
    origin: Uri.parse('http://127.0.0.1:3001'),
    client: MockClient((request) async {
      if (request.url.path.endsWith('/auth/login')) {
        return envelopeResponse(
          {
            'data': {
              'userSlug': 'user-cashier-test',
              'displayName': 'Test Cashier',
              'roleSlug': 'role-cashier',
              'outletSlugs': [outlet],
              'permissions': permissions,
              'csrfToken': 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
              'expiresAt': DateTime.now()
                  .add(const Duration(hours: 1))
                  .toIso8601String(),
            },
          },
          200,
          headers: {
            'set-cookie': 'cafe_pos_session=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa; HttpOnly',
          },
        );
      }
      expect(request.headers['cookie'], startsWith('cafe_pos_session='));
      return handle(request);
    }),
  );
  addTearDown(api.dispose);
  await api.signIn('cashier@example.test', 'test password');
  return api;
}

http.Response response(Object data, {Map<String, Object?>? meta}) =>
    envelopeResponse({'data': data, 'meta': ?meta}, 200);

void main() {
  test(
    'Khalti checkout sends the authorized POST and validates the redirect',
    () async {
      var url = 'https://pay.khalti.com/test';
      final api = await signIn((request) async {
        expect(request.method, 'POST');
        expect(
          request.url.path,
          endsWith('/outlets/$outlet/billing/tenders/$tenderSlug/checkout'),
        );
        expect(request.headers['X-CSRF-Token'], isNotEmpty);
        expect(request.headers['Idempotency-Key'], isNotEmpty);
        return response({
          'kind': 'redirect',
          'expiresAt': '2026-11-29T10:00:00Z',
          'url': url,
        });
      }, ['payment.create']);
      final service = PaymentCheckoutService(api);
      final checkout = await service.startKhalti(outlet, tenderSlug);
      expect(checkout.url.host, 'pay.khalti.com');
      expect(checkout.expiresAt, DateTime.utc(2026, 11, 29, 10));
      for (final invalidUrl in [
        'http://pay.khalti.com/test',
        'https://pay.khalti.com:8443/test',
        'https://example.test/test',
      ]) {
        url = invalidUrl;
        await expectLater(
          service.startKhalti(outlet, tenderSlug),
          throwsA(isA<CafeApiException>()),
        );
      }
    },
  );

  testWidgets(
    'Khalti app resume offers staff verification without auto-payment',
    (tester) async {
      const channel = MethodChannel('plugins.flutter.io/url_launcher');
      final messenger = tester.binding.defaultBinaryMessenger;
      var launches = 0;
      messenger.setMockMethodCallHandler(channel, (call) async {
        expect(call.method, 'launch');
        expect(call.arguments['url'], 'https://test-pay.khalti.com/fixture');
        launches++;
        return true;
      });
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
      var checkoutRequests = 0;
      final api = await signIn((request) async {
        expect(
          request.url.path,
          endsWith('/outlets/$outlet/billing/tenders/$tenderSlug/checkout'),
        );
        checkoutRequests++;
        return response({
          'kind': 'redirect',
          'url': 'https://test-pay.khalti.com/fixture',
          'expiresAt': DateTime.now()
              .add(const Duration(minutes: 5))
              .toIso8601String(),
        });
      }, ['payment.create']);
      bool? requestedVerification;
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) => Scaffold(
              body: TextButton(
                onPressed: () async {
                  requestedVerification = await showDialog<bool>(
                    context: context,
                    builder: (_) => MobileKhaltiCheckout(
                      service: PaymentCheckoutService(api),
                      outlet: outlet,
                      tender: tenderSlug,
                      amountPaisa: 12005,
                    ),
                  );
                },
                child: const Text('Open payment'),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Open payment'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Open Khalti'));
      await tester.pumpAndSettle();
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(launches, 1);
      expect(checkoutRequests, 1);
      expect(requestedVerification, isNull);
      expect(
        find.text('Confirm the outcome with a server status check.'),
        findsOneWidget,
      );
      await tester.tap(find.text('Verify at bill'));
      await tester.pumpAndSettle();
      expect(requestedVerification, isTrue);
      expect(checkoutRequests, 1);
    },
  );

  testWidgets('Legacy outlet currency changes only after explicit review', (
    tester,
  ) async {
    final saved = <Map<String, dynamic>>[];
    var configured = 'USD';
    final api = await signIn((request) async {
      if (request.method == 'PATCH') {
        final payload = jsonDecode(request.body) as Map<String, dynamic>;
        saved.add(payload);
        configured = (payload['currency'] as String?) ?? configured;
        return response({
          'slug': outlet,
          'name': 'Fixture outlet',
          'currency': configured,
          'timeZone': 'Asia/Kathmandu',
          'businessDate': '2026-11-29',
        });
      }
      if (request.url.path.endsWith('/business')) {
        return response({'slug': 'business-fixture', 'name': 'Fixture cafe'});
      }
      expect(request.url.path, endsWith('/outlets'));
      return response(
        [
          {
            'slug': outlet,
            'name': 'Fixture outlet',
            'currency': configured,
            'timeZone': 'Asia/Kathmandu',
            'businessDate': '2026-11-29',
          },
        ],
        meta: {'nextCursor': null},
      );
    }, ['outlet.read', 'outlet.settings.manage']);
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(body: OutletsPage(api: api)),
      ),
    );
    await tester.pumpAndSettle();
    expect(
      find.textContaining('Currency review required (USD)'),
      findsOneWidget,
    );
    await tester.tap(find.byTooltip('Outlet settings'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(saved.single.containsKey('currency'), false);

    await tester.tap(find.byTooltip('Outlet settings'));
    await tester.pumpAndSettle();
    final confirmCurrency = find.text(
      'Set outlet currency to NPR after review',
    );
    await tester.ensureVisible(confirmCurrency);
    await tester.tap(confirmCurrency);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(saved.last['currency'], 'NPR');
    expect(find.textContaining('Currency review required'), findsNothing);
  });

  testWidgets('Merchant settings show and clear the server field error', (
    tester,
  ) async {
    final api = await signIn((request) async {
      if (request.method == 'PUT') {
        return http.Response(
          jsonEncode({
            'data': null,
            'status': {
              'success': false,
              'code': 'INVALID_INPUT',
              'message': 'Invalid gateway configuration',
              'errors': [
                {
                  'field': 'merchantId',
                  'code': 'TOO_SMALL',
                  'message': 'Use the full merchant identifier.',
                },
              ],
            },
            'meta': {
              'timestamp': '2026-11-29T01:44:00.000Z',
              'requestId': 'req-fixture',
            },
          }),
          400,
        );
      }
      return response(
        [
          {
            'provider': 'esewa',
            'merchantId': 'EPAYTEST',
            'mode': 'sandbox',
            'enabled': true,
          },
        ],
        meta: {
          'supportedProviders': ['esewa'],
        },
      );
    }, ['outlet.settings.view', 'outlet.settings.manage']);
    await tester.pumpWidget(
      MaterialApp(
        home: MobileGatewaysPage(
          api: api,
          session: api.session.value!,
          outlet: outlet,
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Configure'));
    await tester.pumpAndSettle();
    await tester.tap(
      find.widgetWithText(FilledButton, 'Save merchant profile'),
    );
    await tester.pumpAndSettle();
    expect(find.text('Use the full merchant identifier.'), findsOneWidget);
    await tester.enterText(find.byType(TextFormField).first, 'EPAY-UPDATED');
    await tester.pumpAndSettle();
    expect(find.text('Use the full merchant identifier.'), findsNothing);
  });

  testWidgets(
    'Fiscal page keeps stored records visible while writes are paused',
    (tester) async {
      final api = await signIn((request) async {
        expect(request.method, 'GET');
        expect(request.url.path, endsWith('/billing/fiscal'));
        return response(
          [
            {
              'slug': 'fiscal-existing',
              'number': 'P-0001',
              'status': 'queued',
              'kind': 'invoice',
              'receipt': 'C-0001',
              'date': '2083.08.10',
              'taxablePaisa': 0,
              'vatPaisa': 0,
              'exemptPaisa': 1000,
            },
          ],
          meta: {'liveEnabled': false, 'preparationEnabled': false},
        );
      }, ['fiscal.view', 'fiscal.prepare', 'fiscal.submit', 'invoice.view']);
      await tester.pumpWidget(
        MaterialApp(
          home: MobileFiscalPage(
            api: api,
            session: api.session.value!,
            outlet: outlet,
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('P-0001'), findsOneWidget);
      expect(
        find.text('New fiscal documents require approved financial snapshots.'),
        findsOneWidget,
      );
      expect(find.text('Prepare fiscal document'), findsNothing);
    },
  );

  testWidgets('Fiscal preview keeps the credit note separate from its sale', (
    tester,
  ) async {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(390, 844);
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    const fiscalSlug = 'fiscal-credit-test';
    var documentReads = 0;
    var integrity = 'matched';
    final api = await signIn((request) async {
      expect(
        request.url.path,
        endsWith('/outlets/$outlet/billing/fiscal/$fiscalSlug'),
      );
      documentReads++;
      return response({
        'kind': 'credit_note',
        'integrity': integrity,
        'number': 'CN-42',
        'date': '2083.08.12',
        'fiscalYear': '2083.084',
        'issuer': {'name': 'Test Cafe', 'outlet': 'Patan', 'pan': '123456789'},
        'buyer': {'name': 'Test Buyer', 'pan': null},
        'totals': {
          'taxablePaisa': 885,
          'vatPaisa': 115,
          'exemptPaisa': 0,
          'totalPaisa': 1000,
        },
        'original': {'number': 'TI-38'},
        'refund': {
          'amountPaisa': 1000,
          'method': 'cash',
          'reason': 'Partial return',
        },
        'cbms': {'status': 'prepared'},
        'preparedBy': 'Test Cashier',
        'referenceCode': 'cafepos:fiscal:fiscal-credit-test',
        'receipt': {
          'number': 'R-38',
          'orderNumber': '38',
          'outletName': 'Patan',
          'businessDate': '2026-11-28',
          'subtotalPaisa': 12000,
          'discountPaisa': 0,
          'chargePaisa': 0,
          'refundedPaisa': 1000,
          'totalPaisa': 12000,
          'items': [
            {'name': 'Latte', 'quantity': 1, 'unitPaisa': 12000},
          ],
          'tenders': [],
        },
      });
    }, ['fiscal.view', 'invoice.view']);
    await tester.pumpWidget(
      MaterialApp(
        home: MobileFiscalPreview(
          service: FiscalService(api),
          outlet: outlet,
          slug: fiscalSlug,
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('CREDIT NOTE'), findsOneWidget);
    expect(find.text('Total credit'), findsOneWidget);
    expect(find.text('NPR 10.00'), findsWidgets);
    expect(find.text('NPR 120.00'), findsNothing);
    await tester.tap(
      find.descendant(
        of: find.byType(SegmentedButton<bool>),
        matching: find.text('Source receipt'),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(ThermalReceipt), findsOneWidget);
    expect(find.text('NPR 120.00'), findsWidgets);
    expect(find.text('Total credit'), findsNothing);
    expect(documentReads, 1);
    final print = find.widgetWithText(FilledButton, 'Print 80 mm');
    expect(tester.widget<FilledButton>(print).onPressed, isNotNull);
    integrity = 'requires_review';
    await tester.tap(find.byTooltip('Refresh fiscal receipt'));
    await tester.pumpAndSettle();
    expect(documentReads, 2);
    expect(tester.widget<FilledButton>(print).onPressed, isNull);
    final share = find.widgetWithText(OutlinedButton, 'Share A4 PDF');
    expect(tester.widget<OutlinedButton>(share).onPressed, isNull);
    expect(find.textContaining('PDF export is unavailable'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'Billing renders the amount QR and blocks checkout on a tender under review',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(390, 844);
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      var detailReads = 0;
      const url = 'https://example.test/pay#test-checkout';
      final summary = {
        'slug': billSlug,
        'orderSlug': 'order-ticket-test',
        'orderNumber': '0042',
        'position': 1,
        'totalPaisa': 12000,
        'subtotalPaisa': 12000,
        'availablePaisa': 0,
        'remainingPaisa': 12000,
        'pendingPaisa': 12000,
        'discountPaisa': 0,
        'chargePaisa': 0,
        'version': 2,
      };
      final api = await signIn((request) async {
        final path = request.url.path;
        if (path.endsWith('/billing/bills')) {
          expect(request.url.queryParameters['compact'], 'true');
          return response([summary], meta: {'nextCursor': null});
        }
        if (path.endsWith('/billing/bills/$billSlug')) {
          detailReads++;
          return response({
            ...summary,
            'items': [
              {'name': 'Latte', 'quantity': 1},
            ],
            'tenders': [
              {
                'slug': tenderSlug,
                'method': 'esewa',
                'amountPaisa': 8550,
                'status': 'pending',
                'paymentStatus': 'pending',
              },
              {
                'slug': 'tender-review-khalti-test',
                'method': 'khalti',
                'amountPaisa': 3450,
                'status': 'pending',
                'paymentStatus': 'requires_review',
                'reviewReason': 'PROVIDER_TIMEOUT',
                'reference': null,
              },
            ],
          });
        }
        if (path.endsWith('/billing/methods')) {
          return response({'esewa': 'sandbox'});
        }
        if (path.endsWith('/billing/tenders/$tenderSlug/checkout')) {
          return response({
            'paymentLink': {
              'url': url,
              'expiresAt': DateTime.now()
                  .add(const Duration(minutes: 10))
                  .toIso8601String(),
            },
          });
        }
        fail('Unexpected request: $path');
      }, ['bill.view', 'payment.create']);
      await tester.pumpWidget(
        MaterialApp(
          home: MobileBillingPage(
            api: api,
            session: api.session.value!,
            outlet: outlet,
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(detailReads, 0);
      await tester.tap(find.text('Open bill'));
      await tester.pumpAndSettle();
      expect(detailReads, 1);
      expect(find.textContaining('Under review'), findsOneWidget);
      expect(find.textContaining('amount remains reserved'), findsOneWidget);
      expect(find.text('Open checkout'), findsNothing);
      await tester.tap(find.text('Payment QR'));
      await tester.pumpAndSettle();
      expect(find.text('eSewa payment QR'), findsOneWidget);
      expect(find.text('NPR 85.50'), findsOneWidget);
      expect(find.byType(QrImageView), findsOneWidget);
      expect(tester.widget<CafeQr>(find.byType(CafeQr)).value, url);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );

  testWidgets(
    'Daybook shows server totals and reads only the selected register drawer',
    (tester) async {
      final api = await signIn((request) async {
        final path = request.url.path;
        if (path.endsWith('/counter/daybook')) {
          return response({
            'businessDate': '2026-11-28',
            'tenders': [
              {
                'method': 'cash',
                'confirmedPaisa': 15500,
                'pendingPaisa': 0,
                'refundedPaisa': 1000,
                'netPaisa': 14500,
              },
            ],
          });
        }
        if (path.endsWith('/counter/registers')) {
          return response([
            {'slug': 'register-main-test', 'name': 'Main counter'},
          ]);
        }
        if (path.endsWith('/counter/drawers')) {
          expect(
            request.url.queryParameters['registerSlug'],
            'register-main-test',
          );
          return response([
            {
              'slug': 'drawer-main-test',
              'registerName': 'Main counter',
              'status': 'closed',
              'businessDate': '2026-11-28',
              'openingFloatPaisa': 2000,
              'expectedPaisa': 16500,
              'countedPaisa': 16500,
              'variancePaisa': 0,
              'movements': [],
            },
          ]);
        }
        fail('Unexpected request: $path');
      }, ['drawer.view']);
      await tester.pumpWidget(
        MaterialApp(
          home: MobileDaybookPage(
            api: api,
            session: api.session.value!,
            outlet: outlet,
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.textContaining('Net NPR 145.00'), findsOneWidget);
      expect(find.text('Counted cash · NPR 165.00'), findsOneWidget);
      expect(find.text('Open drawer'), findsNothing);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );
}
