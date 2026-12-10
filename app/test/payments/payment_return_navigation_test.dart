import 'package:cafepos_mobile/app.dart';
import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/linking/deep_link_service.dart';
import 'package:cafepos_mobile/core/linking/deep_link_validator.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/testing.dart';

import '../api_fixture.dart';
import '../secure_storage_test.dart';

void main() {
  testWidgets(
    'cold returns wait for sign-in and warm foreign links are ignored',
    (tester) async {
      const channel = MethodChannel('test/pos/payment-returns');
      final messenger = tester.binding.defaultBinaryMessenger;
      messenger.setMockMethodCallHandler(channel, (call) async {
        expect(call.method, 'getInitialLink');
        return 'cafepos://payment-return?provider=esewa&outlet=outlet-fixture&tender=tender-1';
      });
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
      var verifyCalls = 0;
      final api = CafeApi(
        origin: Uri.parse(host),
        client: MockClient((request) async {
          if (request.url.path == '/api/v2/auth/login') {
            return envelopeResponse(
              {'data': identity()},
              200,
              headers: {
                'set-cookie': 'cafe_pos_session=$fixtureToken; HttpOnly',
              },
            );
          }
          expect(
            request.url.path,
            '/api/v2/outlets/outlet-fixture/billing/tenders/tender-1/verify',
          );
          verifyCalls++;
          return envelopeResponse({
            'data': {'state': 'pending'},
          }, 200);
        }),
      );
      addTearDown(api.dispose);
      await tester.pumpWidget(
        CafePosApp(
          api: api,
          paymentLinks: DeepLinkService(
            validator: const DeepLinkValidator(),
            channel: channel,
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(verifyCalls, 0);

      await api.signIn('staff@example.test', 'fixture-only');
      await tester.pumpAndSettle();
      expect(find.text('Payment still pending'), findsOneWidget);
      expect(verifyCalls, 1);
      await tester.pageBack();
      await tester.pumpAndSettle();

      await messenger.handlePlatformMessage(
        channel.name,
        const StandardMethodCodec().encodeMethodCall(
          const MethodCall(
            'onLink',
            'cafepos://payment-return?provider=esewa&outlet=foreign-outlet&tender=tender-2',
          ),
        ),
        (_) {},
      );
      await tester.pumpAndSettle();
      expect(verifyCalls, 1);
      expect(find.text('Payment verification'), findsNothing);
    },
  );
}
