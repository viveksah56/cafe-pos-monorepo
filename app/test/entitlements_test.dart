import 'package:cafepos_mobile/features/subscriptions/data/entitlements_model.dart';
import 'package:cafepos_mobile/core/errors/error_mapper.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;

void main() {
  test(
    'entitlements display restricted features and zero remaining capacity',
    () {
      final data = Entitlements.fromJson({
        'access': 'expired',
        'features': {'procurement': false},
        'limits': {
          'max_outlets': {
            'used': 5,
            'maximum': 3,
            'remaining': 0,
            'unlimited': false,
            'configured': true,
            'overLimit': true,
            'excess': 2,
            'canCreate': false,
          },
        },
      });
      expect(data.features['procurement'], false);
      expect(data.limits['max_outlets']?.capacity, '3 maximum · 0 remaining');
      expect(data.limits['max_outlets']?.excess, 2);
      expect(data.notice, contains('Authorized recovery'));
    },
  );

  test(
    'the shared API parser retains standardized entitlement error codes',
    () {
      final error = responseError(
        http.Response(
          '{"data":null,"status":{"success":false,"code":"PLAN_STAFF_LIMIT_REACHED","message":"Seat cap reached"},"meta":{"requestId":"req-fixture","timestamp":"2026-11-30T00:00:00.000Z"}}',
          409,
          headers: {'content-type': 'application/json'},
        ),
      );
      expect(error.code, 'PLAN_STAFF_LIMIT_REACHED');
      expect(error.message, 'Seat cap reached');
    },
  );
}
