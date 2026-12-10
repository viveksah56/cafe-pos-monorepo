import 'package:material_ui/material_ui.dart';
import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';

import '../data/subscription_model.dart';
import '../data/subscription_service.dart';
import 'widgets/entitlements_panel.dart';

class SubscriptionPage extends StatefulWidget {
  const SubscriptionPage({
    super.key,
    required this.api,
    required this.businessSlug,
  });
  final CafeApi api;
  final String businessSlug;

  @override
  State<SubscriptionPage> createState() => _SubscriptionPageState();
}

class _SubscriptionPageState extends State<SubscriptionPage> {
  SubscriptionService get service => SubscriptionService(widget.api);
  late Future<MobileSubscription?> _subscription = service.current(
    widget.businessSlug,
  );
  late Future<(List<MobileSubscriptionInvoice>, String?)> _invoices = service
      .invoices(widget.businessSlug);
  late Future<List<MobileCustomPlanOffer>> _offers = service.customOffers(
    widget.businessSlug,
  );
  String? _cursor;

  void _reload() => setState(() {
    _subscription = service.current(widget.businessSlug);
    _invoices = service.invoices(widget.businessSlug, cursor: _cursor);
    _offers = service.customOffers(widget.businessSlug);
  });

  void _page(String? cursor) => setState(() {
    _cursor = cursor;
    _invoices = service.invoices(widget.businessSlug, cursor: cursor);
  });

  String _formattedDate(BuildContext context, DateTime date) =>
      MaterialLocalizations.of(context).formatMediumDate(date.toLocal());

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Subscription'),
      actions: [
        IconButton(
          onPressed: _reload,
          icon: const Icon(Icons.refresh),
          tooltip: 'Refresh subscription',
        ),
      ],
    ),
    body: ScreenList(
      children: [
        AsyncPanel(
          future: _subscription,
          retry: _reload,
          builder: (record) => SurfacePanel(
            child: record == null
                ? const Text('This business has no subscription.')
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 8,
                    children: [
                      Text(
                        record.planName,
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      Text(
                        '${record.status.replaceAll('_', ' ')} · version ${record.version}',
                      ),
                      Text('${npr(record.amountMinor)} · ${record.interval}'),
                      if (record.periodStart case final DateTime start)
                        Text(
                          'Current term began ${_formattedDate(context, start)}',
                        ),
                      if (record.deadline case final DateTime deadline)
                        Text(
                          '${switch (record.status) {
                            'trialing' => 'Trial ends',
                            'past_due' => 'Grace period ends',
                            _ => 'Current term ends',
                          }} ${_formattedDate(context, deadline)}',
                        ),
                      if (record.nextPlanName != null)
                        Text('Next plan ${record.nextPlanName}'),
                      if (record.cancelAtPeriodEnd)
                        const Text('Cancellation is scheduled.'),
                    ],
                  ),
          ),
        ),
        const SizedBox(height: 12),
        EntitlementsPanel(api: widget.api, businessSlug: widget.businessSlug),
        AsyncPanel(
          future: _offers,
          retry: _reload,
          builder: (offers) => offers.isEmpty
              ? const SizedBox.shrink()
              : SurfacePanel(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 6,
                    children: [
                      Text(
                        'Custom plan offers',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      for (final offer in offers)
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          title: Text(offer.planName),
                          subtitle: Text(
                            '${offer.status}${offer.expiresAt != null ? ' · Expires ${_formattedDate(context, offer.expiresAt!)}' : ''}',
                          ),
                        ),
                    ],
                  ),
                ),
        ),
        const Text('Subscription changes are managed on the web.'),
        const SizedBox(height: 16),
        Text('Invoices', style: Theme.of(context).textTheme.titleLarge),
        AsyncPanel(
          future: _invoices,
          retry: _reload,
          builder: (result) {
            final (rows, next) = result;
            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (rows.isEmpty) const Text('No subscription invoices.'),
                for (final invoice in rows)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text(invoice.number),
                    subtitle: Text(
                      '${invoice.status} · ${npr(invoice.totalMinor)}'
                      '${invoice.receiptNumber == null ? '' : '\nReceipt ${invoice.receiptNumber}'}',
                    ),
                  ),
                if (_cursor != null)
                  TextButton(
                    onPressed: () => _page(null),
                    child: const Text('First page'),
                  ),
                if (next != null)
                  TextButton(
                    onPressed: () => _page(next),
                    child: const Text('Next page'),
                  ),
              ],
            );
          },
        ),
      ],
    ),
  );
}
