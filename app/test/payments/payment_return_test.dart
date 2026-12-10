import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/linking/deep_link_validator.dart';
import 'package:cafepos_mobile/features/payments/data/payment_return_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/testing.dart';

import '../api_fixture.dart';
import '../secure_storage_test.dart';

void main() {
  const validator = DeepLinkValidator();

  test(
    'rejects cross-tenant outlet return and verifies backend-authoritatively',
    () async {
      var verifyCalls = 0;
      final api = CafeApi(
        origin: Uri.parse(host),
        sessionStorage: MemorySessionStorage(),
        client: MockClient((request) async {
          if (request.url.path == '/api/v2/auth/login') {
            return envelopeResponse(
              {'data': identity()},
              200,
              headers: {
                'set-cookie':
                    'cafe_pos_session=$fixtureToken; Secure; HttpOnly',
              },
            );
          }
          verifyCalls++;
          expect(
            request.url.path,
            '/api/v2/outlets/out-1/billing/tenders/tnd-1/verify',
          );
          return envelopeResponse({
            'data': {'state': 'pending'},
          }, 200);
        }),
      );
      await api.signIn('staff@example.test', 'fixture-only');
      final service = PaymentReturnService(api);
      final foreignLink = validator.parsePaymentReturn(
        Uri.parse(
          'cafepos://payment-return?provider=khalti&outlet=out-foreign&tender=tnd-9&status=completed',
        ),
      );
      await expectLater(
        service.verifyReturn(
          link: foreignLink,
          authorizedOutletSlugs: {'out-1'},
        ),
        throwsA(isA<DeepLinkValidationException>()),
      );
      expect(verifyCalls, 0);

      // Even if deep link claims status=completed, backend pending keeps receipt locked.
      final localLink = validator.parsePaymentReturn(
        Uri.parse(
          'cafepos://payment-return?provider=khalti&outlet=out-1&tender=tnd-1&status=completed',
        ),
      );
      final result = await service.verifyReturn(
        link: localLink,
        authorizedOutletSlugs: {'out-1'},
      );
      expect(result.outcome, PaymentReturnOutcome.pending);
      expect(result.receiptAllowed, false);
    },
  );
}
