import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/payments/data/payment_recovery_model.dart';
import 'package:cafepos_mobile/features/payments/data/payment_recovery_service.dart';

class MobilePaymentReviewPage extends StatefulWidget {
  const MobilePaymentReviewPage({
    super.key,
    required this.api,
    required this.outlet,
  });
  final CafeApi api;
  final String outlet;

  @override
  State<MobilePaymentReviewPage> createState() =>
      _MobilePaymentReviewPageState();
}

class _MobilePaymentReviewPageState extends State<MobilePaymentReviewPage> {
  PaymentRecoveryService get service => PaymentRecoveryService(widget.api);
  late Future<(List<PosJson>, String?)> _page;
  String? _cursor;

  @override
  void initState() {
    super.initState();
    _page = service.reviews(widget.outlet);
  }

  void _reload() {
    setState(() => _page = service.reviews(widget.outlet, cursor: _cursor));
  }

  void _details(String slug) {
    showDialog<void>(
      context: context,
      builder: (context) => _PaymentReviewDetails(
        load: () => service.details(widget.outlet, slug),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Payment review'),
      actions: [
        IconButton(
          onPressed: _reload,
          icon: const Icon(Icons.refresh),
          tooltip: 'Refresh status',
        ),
      ],
    ),
    body: AsyncPanel(
      future: _page,
      retry: _reload,
      builder: (page) {
        final (rows, next) = page;
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            const Text(paymentReviewGuidance),
            if (rows.isEmpty)
              const ListTile(title: Text('No unresolved payments.')),
            for (final payment in rows)
              ListTile(
                title: Text(
                  '${paymentMethodLabels[payment['provider']] ?? payment['provider']} · ${npr(rowInt(payment, 'amountMinor'))}',
                ),
                subtitle: Text(
                  '${PaymentRecoveryStatus.parse(payment['paymentStatus'])?.label ?? 'Unknown status'}\n${rowSlug(payment)}',
                ),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => _details(rowSlug(payment)),
              ),
            if (_cursor != null)
              TextButton(
                onPressed: () {
                  _cursor = null;
                  _reload();
                },
                child: const Text('First page'),
              ),
            if (next != null)
              TextButton(
                onPressed: () {
                  _cursor = next;
                  _reload();
                },
                child: const Text('Next page'),
              ),
          ],
        );
      },
    ),
  );
}

class _PaymentReviewDetails extends StatefulWidget {
  const _PaymentReviewDetails({required this.load});
  final Future<PosJson> Function() load;

  @override
  State<_PaymentReviewDetails> createState() => _PaymentReviewDetailsState();
}

class _PaymentReviewDetailsState extends State<_PaymentReviewDetails> {
  late Future<PosJson> _details = widget.load();

  void _reload() => setState(() => _details = widget.load());

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Payment details'),
    scrollable: true,
    content: AsyncPanel(
      future: _details,
      retry: _reload,
      builder: (payment) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        spacing: 8,
        children: [
          Text(
            PaymentRecoveryStatus.parse(payment['paymentStatus'])?.label ??
                'Unknown status',
          ),
          Text('Expected ${npr(rowInt(payment, 'amountMinor'))}'),
          Text('Payment ${rowSlug(payment)}'),
          Text('Bill ${payment['billSlug']}'),
          Text(
            'Provider reference ${payment['providerReference'] ?? 'unavailable'}',
          ),
          if (payment['lastVerifiedAt'] != null)
            Text('Last checked ${payment['lastVerifiedAt']}'),
          if (payment['reviewReason'] case final String reason)
            Text(reviewReasonLabel(reason)),
          for (final event in objectList(payment['history']).take(12))
            Text(
              reviewReasonLabel(
                rowText(event, 'action').replaceFirst('payment.', ''),
              ),
            ),
        ],
      ),
    ),
    actions: [
      TextButton(onPressed: _reload, child: const Text('Refresh status')),
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Done'),
      ),
    ],
  );
}
