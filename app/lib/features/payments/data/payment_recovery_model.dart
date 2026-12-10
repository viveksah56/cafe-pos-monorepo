enum PaymentRecoveryStatus {
  created('Reserved'),
  initiating('Opening checkout'),
  pending('Pending verification'),
  requiresReview('Under review'),
  verifiedSuccess('Verified payment'),
  verifiedFailed('Closed without payment');

  const PaymentRecoveryStatus(this.label);
  final String label;

  bool get canOpenCheckout => this == created || this == pending;

  static PaymentRecoveryStatus? parse(Object? code) => switch (code) {
    'created' => created,
    'initiating' => initiating,
    'pending' => pending,
    'requires_review' => requiresReview,
    'verified_success' => verifiedSuccess,
    'verified_failed' => verifiedFailed,
    _ => null,
  };
}

const paymentReviewGuidance =
    'The amount remains reserved. Check the original payment status or contact an authorized operator before collecting it again.';

String reviewReasonLabel(String reason) =>
    reason.toLowerCase().replaceAll('_', ' ');
