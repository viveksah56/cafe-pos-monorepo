import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';

class ShiftSummary extends StatefulWidget {
  const ShiftSummary({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;

  @override
  State<ShiftSummary> createState() => _ShiftSummaryState();
}

class _ShiftSummaryState extends State<ShiftSummary> {
  late Future<PosJson> _summary;

  @override
  void initState() {
    super.initState();
    _summary = widget.api.dashboard(widget.outlet);
  }

  void _reload() =>
      setState(() => _summary = widget.api.dashboard(widget.outlet));

  @override
  Widget build(BuildContext context) => AsyncPanel(
    future: _summary,
    retry: _reload,
    builder: (data) {
      final session = widget.session;
      final sales = data['sales'] as PosJson;
      final drawers = data['cashier'] as PosJson;
      final kitchen = data['kitchen'] as PosJson;
      final floor = data['floor'] as PosJson;
      final manager = data['manager'] as PosJson;
      final stats = <(String, String, IconData)>[
        if (session.can('reports.sales.read'))
          (
            'Sales today',
            npr(sales['todaySalesPaisa'] as int),
            Icons.payments_outlined,
          ),
        if (session.can('drawer.view'))
          (
            'Open drawers',
            '${drawers['openDrawers']}',
            Icons.account_balance_wallet_outlined,
          ),
        if (session.can('bill.view'))
          (
            'Open bills',
            '${drawers['openBillsCount']}',
            Icons.receipt_long_outlined,
          ),
        if (session.can('floor.view'))
          (
            'Occupied tables',
            '${floor['occupiedTables']} / ${floor['totalTables']}',
            Icons.table_restaurant_outlined,
          ),
        if (session.can('ticket.view') && session.can('station.view'))
          (
            'In preparation',
            '${(kitchen['queued'] as int) + (kitchen['preparing'] as int)}',
            Icons.restaurant_outlined,
          ),
        if (session.can('ticket.view') && session.can('station.view'))
          ('Ready', '${kitchen['ready']}', Icons.task_alt_outlined),
        if (session.can('stock.view'))
          (
            'Low-stock items',
            '${manager['lowStockCount']}',
            Icons.inventory_2_outlined,
          ),
      ];
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 8,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Outlet activity',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
              ),
              IconButton(
                icon: const Icon(Icons.refresh),
                tooltip: 'Refresh activity',
                onPressed: _reload,
              ),
            ],
          ),
          LayoutBuilder(
            builder: (context, bounds) {
              final columns = bounds.maxWidth >= 600
                  ? 3
                  : bounds.maxWidth >= 310
                  ? 2
                  : 1;
              final width = (bounds.maxWidth - 10 * (columns - 1)) / columns;
              return Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  for (final (label, value, icon) in stats)
                    SizedBox(
                      width: width,
                      child: SurfacePanel(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 8,
                          children: [
                            Icon(
                              icon,
                              color: Theme.of(context).colorScheme.primary,
                            ),
                            Text(
                              label,
                              style: Theme.of(context).textTheme.bodyMedium,
                            ),
                            Text(
                              value,
                              style: Theme.of(context).textTheme.titleLarge,
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              );
            },
          ),
        ],
      );
    },
  );
}
