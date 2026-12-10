import 'package:flutter_test/flutter_test.dart';
import 'package:cafepos_mobile/features/payments/data/payment_recovery_model.dart';

void main() {
  test('requires review preserves the reservation and closes checkout', () {
    final status = PaymentRecoveryStatus.parse('requires_review');
    expect(status?.label, 'Under review');
    expect(status?.canOpenCheckout, false);
    expect(
      reviewReasonLabel('MISSING_PROVIDER_REFERENCE'),
      'missing provider reference',
    );
    expect(paymentReviewGuidance, contains('amount remains reserved'));
  });

  test('opening and terminal statuses cannot open checkout', () {
    for (final status in [
      'initiating',
      'verified_success',
      'verified_failed',
    ]) {
      expect(PaymentRecoveryStatus.parse(status)?.canOpenCheckout, false);
    }
    expect(PaymentRecoveryStatus.parse('pending')?.canOpenCheckout, true);
  });
}
