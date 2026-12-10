import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_billing_page.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileFulfillmentPage extends StatefulWidget {
  const MobileFulfillmentPage({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
  });

  final CafeApi api;
  final StaffSession session;
  final String outlet;

  @override
  State<MobileFulfillmentPage> createState() => _MobileFulfillmentPageState();
}

class _MobileFulfillmentPageState extends State<MobileFulfillmentPage> {
  static const steps = [
    (
      action: 'dispatch',
      permission: 'order.send',
      title: 'Send to preparation',
    ),
    (action: 'cancel', permission: 'order.void', title: 'Cancel booking'),
    (
      action: 'complete',
      permission: 'order.fulfill',
      title: 'Complete fulfillment',
    ),
  ];
  bool _history = false;

  @override
  Widget build(BuildContext context) => OpsScreen(
    key: ValueKey(_history),
    api: widget.api,
    session: widget.session,
    outlet: widget.outlet,
    title: 'Scheduled orders',
    load: () => widget.api.operationList(
      widget.outlet,
      '/fulfillment/scheduled${_history ? '?history=true' : ''}',
    ),
    buildRecords: (actions, rows) => [
      SegmentedButton<bool>(
        segments: const [
          ButtonSegment(value: false, label: Text('Active bookings')),
          ButtonSegment(value: true, label: Text('Recent history')),
        ],
        selected: {_history},
        onSelectionChanged: (value) => setState(() => _history = value.single),
      ),
      if (rows.isEmpty)
        Text(
          _history ? 'No recent scheduled orders.' : 'No active scheduled orders. Create a booking at the cash counter.',
        ),
      for (final row in rows)
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              spacing: 8,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  rowText(row, 'customerName'),
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                Text(
                  '${row['channel'] == 'delivery' ? 'Delivery' : 'Pickup'} · ${displaySchedule(context, rowText(row, 'scheduledAt'))}',
                ),
                Text(
                  '${rowText(row, 'status')} · ${npr(rowInt(row, 'expectedTotalPaisa'))}',
                ),
                Text(rowText(row, 'contact')),
                if (row['address'] is String) Text(rowText(row, 'address')),
                if (row['orderNumber'] is String)
                  Text('Order ${row['orderNumber']}'),
                Wrap(
                  spacing: 8,
                  runSpacing: 4,
                  children: [
                    if (row['orderSlug'] is String && actions.can('bill.view'))
                      OutlinedButton(
                        onPressed: () => actions.open(
                          MobileBillingPage(
                            api: widget.api,
                            session: widget.session,
                            outlet: widget.outlet,
                            orderSlug: row['orderSlug'] as String,
                          ),
                          reload: true,
                        ),
                        child: const Text('Open billing'),
                      ),
                    for (final step in steps)
                      if (actions.can(step.permission) &&
                          (step.action == 'complete'
                              ? row['status'] == 'dispatched' &&
                                    row['readyForCompletion'] == true
                              : row['status'] == 'scheduled'))
                        OutlinedButton(
                          onPressed: () => actions.command(
                            title: step.title,
                            description: step.action == 'dispatch'
                                ? 'Release this booking to preparation and apply stock movements.'
                                : 'Confirm this update for ${row['customerName']}.',
                            path:
                                '/fulfillment/scheduled/${row['slug']}/advance',
                            body: (_) => {
                              'action': step.action,
                              'expectedVersion': row['version'],
                            },
                          ),
                          child: Text(step.title),
                        ),
                  ],
                ),
              ],
            ),
          ),
        ),
    ],
  );
}

String displaySchedule(BuildContext context, String iso) {
  final time = DateTime.tryParse(iso)?.toLocal();
  if (time == null) return iso;
  final strings = MaterialLocalizations.of(context);
  return '${strings.formatShortDate(time)} ${strings.formatTimeOfDay(TimeOfDay.fromDateTime(time))}';
}
