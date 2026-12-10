import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/linking/deep_link_validator.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/payments/data/payment_recovery_model.dart';

enum PaymentReturnOutcome { confirmed, pending, requiresReview, failed }

class PaymentReturnResult {
  const PaymentReturnResult({
    required this.outcome,
    required this.tenderSlug,
    required this.outletSlug,
    required this.raw,
    this.receiptAllowed = false,
  });

  final PaymentReturnOutcome outcome;
  final String tenderSlug;
  final String outletSlug;
  final PosJson raw;
  final bool receiptAllowed;
}

class PaymentReturnService {
  PaymentReturnService(this.api);

  final CafeApi api;

  Future<PaymentReturnResult> verifyReturn({
    required PaymentReturnLink link,
    required Set<String> authorizedOutletSlugs,
  }) async {
    if (!authorizedOutletSlugs.contains(link.outletSlug)) {
      throw const DeepLinkValidationException(
        'PAYMENT_RETURN_INVALID',
        'Payment return does not belong to an authorized outlet.',
      );
    }

    // Always verify authoritatively with the backend; never trust deep-link status hints.
    final response = await api.operationWrite(
      link.outletSlug,
      '/billing/tenders/${Uri.encodeComponent(link.tenderSlug)}/verify',
      const {},
      key: api.newCommandKey(),
    );

    final state = (response['state'] as String? ?? '').toLowerCase();
    final recovery = PaymentRecoveryStatus.parse(
      response['paymentStatus'] as String?,
    );

    if (state == 'confirmed' ||
        recovery == PaymentRecoveryStatus.verifiedSuccess) {
      return PaymentReturnResult(
        outcome: PaymentReturnOutcome.confirmed,
        tenderSlug: link.tenderSlug,
        outletSlug: link.outletSlug,
        raw: response,
        receiptAllowed: true,
      );
    }
    if (recovery == PaymentRecoveryStatus.requiresReview ||
        state == 'requires_review') {
      return PaymentReturnResult(
        outcome: PaymentReturnOutcome.requiresReview,
        tenderSlug: link.tenderSlug,
        outletSlug: link.outletSlug,
        raw: response,
      );
    }
    if (state == 'failed' || recovery == PaymentRecoveryStatus.verifiedFailed) {
      return PaymentReturnResult(
        outcome: PaymentReturnOutcome.failed,
        tenderSlug: link.tenderSlug,
        outletSlug: link.outletSlug,
        raw: response,
      );
    }
    return PaymentReturnResult(
      outcome: PaymentReturnOutcome.pending,
      tenderSlug: link.tenderSlug,
      outletSlug: link.outletSlug,
      raw: response,
    );
  }
}
