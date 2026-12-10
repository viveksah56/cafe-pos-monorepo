import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/linking/deep_link_validator.dart';
import 'package:cafepos_mobile/features/payments/data/payment_return_service.dart';
import 'package:cafepos_mobile/features/payments/presentation/payment_return_page.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/testing.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';

import '../test/api_fixture.dart';
import '../test/secure_storage_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('verifies external payment return with backend authority', (
    tester,
  ) async {
    final api = CafeApi(
      origin: Uri.parse(host),
      sessionStorage: MemorySessionStorage(),
      client: MockClient((request) async {
        if (request.url.path == '/api/v2/auth/login') {
          return envelopeResponse(
            {'data': identity()},
            200,
            headers: {
              'set-cookie': 'cafe_pos_session=$fixtureToken; Secure; HttpOnly',
            },
          );
        }
        return envelopeResponse({
          'data': {'state': 'confirmed', 'billSlug': 'bill-1'},
        }, 200);
      }),
    );
    await api.signIn('staff@example.test', 'fixture-only');
    final link = const DeepLinkValidator().parsePaymentReturn(
      Uri.parse(
        'cafepos://payment-return?provider=esewa&outlet=out-1&tender=tnd-1',
      ),
    );
    String? openedBill;
    await tester.pumpWidget(
      MaterialApp(
        home: PaymentReturnPage(
          service: PaymentReturnService(api),
          link: link,
          authorizedOutletSlugs: const {'out-1'},
          onOpenBill: (slug) => openedBill = slug,
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Payment confirmed'), findsOneWidget);
    await tester.tap(find.text('Open bill'));
    expect(openedBill, 'bill-1');
  });
}
