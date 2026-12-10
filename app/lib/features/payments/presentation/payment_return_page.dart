import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/api_error.dart';
import 'package:cafepos_mobile/core/linking/deep_link_validator.dart';
import 'package:cafepos_mobile/features/payments/data/payment_recovery_model.dart';
import 'package:cafepos_mobile/features/payments/data/payment_return_service.dart';

class PaymentReturnPage extends StatefulWidget {
  const PaymentReturnPage({
    super.key,
    required this.service,
    required this.link,
    required this.authorizedOutletSlugs,
    this.onOpenBill,
  });

  final PaymentReturnService service;
  final PaymentReturnLink link;
  final Set<String> authorizedOutletSlugs;
  final ValueChanged<String>? onOpenBill;

  @override
  State<PaymentReturnPage> createState() => _PaymentReturnPageState();
}

class _PaymentReturnPageState extends State<PaymentReturnPage> {
  late Future<PaymentReturnResult> _verification;

  @override
  void initState() {
    super.initState();
    _verification = widget.service.verifyReturn(
      link: widget.link,
      authorizedOutletSlugs: widget.authorizedOutletSlugs,
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Payment verification')),
    body: FutureBuilder<PaymentReturnResult>(
      future: _verification,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 12,
              children: [
                Text(
                  'Unable to verify payment',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Text(apiError(snapshot.error)),
                const Text(paymentReviewGuidance),
              ],
            ),
          );
        }
        final result = snapshot.requireData;
        final billSlug = result.raw['billSlug'];
        final openBill = widget.onOpenBill;
        return Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 12,
            children: [
              Text(switch (result.outcome) {
                PaymentReturnOutcome.confirmed => 'Payment confirmed',
                PaymentReturnOutcome.pending => 'Payment still pending',
                PaymentReturnOutcome.requiresReview => 'Payment under review',
                PaymentReturnOutcome.failed => 'Payment not completed',
              }, style: Theme.of(context).textTheme.headlineSmall),
              Text('Payment ID: ${result.tenderSlug}'),
              if (result.outcome == PaymentReturnOutcome.requiresReview)
                const Text(paymentReviewGuidance),
              if (result.receiptAllowed &&
                  billSlug is String &&
                  openBill != null)
                FilledButton(
                  onPressed: () => openBill(billSlug),
                  child: const Text('Open bill'),
                ),
            ],
          ),
        );
      },
    ),
  );
}
