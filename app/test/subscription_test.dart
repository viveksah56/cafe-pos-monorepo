import 'package:cafepos_mobile/features/subscriptions/data/subscription_model.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test(
    'subscription parses a published plan and uses the trial or grace date',
    () {
      final json = <String, dynamic>{
        'price': {
          'planName': 'Fixture plan',
          'interval': 'yearly',
          'version': 2,
          'amountMinor': 120000,
        },
        'subscriptionStatus': 'trialing',
        'trialEndsAt': '2026-12-05T00:00:00.000Z',
        'currentPeriodEnd': '2027-12-05T00:00:00.000Z',
        'graceEndsAt': '2027-12-09T00:00:00.000Z',
        'cancelAtPeriodEnd': false,
      };
      final trial = MobileSubscription.fromJson(json);
      expect(trial.amountMinor, 120000);
      expect(trial.interval, 'yearly');
      expect(trial.deadline, DateTime.utc(2026, 12, 5));
      expect(
        MobileSubscription.fromJson({...json, 'subscriptionStatus': 'past_due'})
            .deadline,
        DateTime.utc(2027, 12, 9),
      );
    },
  );

  test('an open invoice does not show a receipt', () {
    final row = MobileSubscriptionInvoice.fromJson({
      'invoiceNumber': 'S-FIXTURE',
      'status': 'open',
      'totalMinor': 199999,
      'receiptNumber': null,
    });
    expect(row.status, 'open');
    expect(row.receiptNumber, isNull);
  });
}
