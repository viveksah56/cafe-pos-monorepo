import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_receipt_page.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileHistoryPage extends StatefulWidget {
  const MobileHistoryPage({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;

  @override
  State<MobileHistoryPage> createState() => _MobileHistoryPageState();
}

class _MobileHistoryPageState extends State<MobileHistoryPage> {
  final _search = TextEditingController();
  String _term = '';
  String? _cursor;
  bool _drawers = false;

  @override
  void initState() {
    super.initState();
    _drawers = !widget.session.can('invoice.view');
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => OpsScreen(
    key: ValueKey((_drawers, _term, _cursor)),
    api: widget.api,
    session: widget.session,
    outlet: widget.outlet,
    title: 'Receipts and drawers',
    load: () async {
      if (_drawers) {
        return [
          {
            'data': await widget.api.operationList(
              widget.outlet,
              '/counter/drawers',
            ),
          },
        ];
      }
      final query = Uri(
        queryParameters: {'q': _term, 'limit': '25', 'cursor': ?_cursor},
      );
      final response = await widget.api.operationEnvelope(
        widget.outlet,
        '/counter/receipts?${query.query}',
      );
      return [
        {'data': response.data, 'nextCursor': response.meta.nextCursor},
      ];
    },
    buildRecords: (actions, rows) {
      final data = objectList(rows.single['data']);
      return [
        if (widget.session.can('invoice.view') &&
            widget.session.can('drawer.view'))
          SegmentedButton<bool>(
            segments: const [
              ButtonSegment(value: false, label: Text('Receipts')),
              ButtonSegment(value: true, label: Text('Drawers')),
            ],
            selected: {_drawers},
            onSelectionChanged: (selected) =>
                setState(() => _drawers = selected.single),
          ),
        if (!_drawers)
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _search,
                  decoration: const InputDecoration(
                    labelText: 'Receipt number',
                  ),
                  onSubmitted: (value) => setState(() {
                    _term = value.trim();
                    _cursor = null;
                  }),
                ),
              ),
              IconButton(
                tooltip: 'Search',
                icon: const Icon(Icons.search),
                onPressed: () => setState(() {
                  _term = _search.text.trim();
                  _cursor = null;
                }),
              ),
            ],
          ),
        if (data.isEmpty)
          OpsCard(
            title: _drawers ? 'No drawer records' : 'No matching receipts',
          ),
        for (final row in data)
          if (_drawers)
            OpsCard(
              title: rowText(row, 'registerName'),
              subtitle: '${row['businessDate']} • ${rowStatus(row)}',
              body: [
                Text('Expected ${npr(rowInt(row, 'expectedPaisa'))}'),
                if (row['countedPaisa'] case final int count)
                  Text('Counted ${npr(count)}'),
                if (row['variancePaisa'] case final int variance)
                  Text('Variance ${npr(variance)}'),
                for (final movement in objectList(row['movements']))
                  Text(
                    '${npr(rowInt(movement, 'amountPaisa'))} • ${movement['reason']}',
                  ),
              ],
            )
          else
            OpsCard(
              title: rowText(row, 'number'),
              subtitle: npr(rowInt(row, 'totalPaisa')),
              actions: [
                OutlinedButton(
                  onPressed: () => actions.open(
                    MobileReceiptPage(
                      api: widget.api,
                      session: widget.session,
                      outlet: widget.outlet,
                      slug: rowSlug(row),
                    ),
                    reload: true,
                  ),
                  child: const Text('View receipt'),
                ),
              ],
            ),
        if (!_drawers)
          Wrap(
            spacing: 8,
            children: [
              if (_cursor != null)
                OutlinedButton(
                  onPressed: () => setState(() => _cursor = null),
                  child: const Text('First page'),
                ),
              if (rows.single['nextCursor'] case final String next)
                OutlinedButton(
                  onPressed: () => setState(() => _cursor = next),
                  child: const Text('Next page'),
                ),
            ],
          ),
      ];
    },
  );
}

class MobileSalesPage extends StatefulWidget {
  const MobileSalesPage({
    super.key,
    required this.api,
    required this.session,
    this.outlet,
    this.businessDate,
  });
  final CafeApi api;
  final StaffSession session;
  final String? outlet;
  final String? businessDate;

  @override
  State<MobileSalesPage> createState() => _MobileSalesPageState();
}

class _MobileSalesPageState extends State<MobileSalesPage> {
  DateTimeRange? _period;

  Future<List<PosJson>> load() async {
    final defaultDate =
        widget.businessDate ??
        (await widget.api.outlets()).firstOrNull?.businessDate ??
        iso(DateTime.now());
    final from = _period == null ? defaultDate : iso(_period!.start);
    final to = _period == null ? defaultDate : iso(_period!.end);
    final data = widget.outlet == null
        ? await widget.api.outletSummary(from, to)
        : await widget.api.operationList(
            widget.outlet!,
            '/reports/sales?from=$from&to=$to',
          );
    return [
      {'rows': data, 'from': from, 'to': to},
    ];
  }

  String iso(DateTime date) => date.toIso8601String().substring(0, 10);

  @override
  Widget build(BuildContext context) => OpsScreen(
    key: ValueKey(_period),
    api: widget.api,
    session: widget.session,
    outlet: widget.outlet ?? '',
    title: widget.outlet == null ? 'Outlet summary' : 'Sales reports',
    load: load,
    buildRecords: (_, records) {
      final response = records.single;
      final summary = objectList(response['rows']);
      final overall = widget.outlet == null;
      final collected = summary.fold<int>(
        0,
        (total, row) =>
            total + rowInt(row, overall ? 'netCollectedPaisa' : 'netPaisa'),
      );
      return [
        OpsCard(
          title: 'Net collected',
          subtitle: '${response['from']} through ${response['to']}',
          body: [
            Text(
              npr(collected),
              style: Theme.of(context).textTheme.headlineSmall,
            ),
          ],
          actions: [
            OutlinedButton.icon(
              icon: const Icon(Icons.date_range),
              label: const Text('Change dates'),
              onPressed: () async {
                final next = await showDateRangePicker(
                  context: context,
                  firstDate: DateTime(2020),
                  lastDate: DateTime.now(),
                  initialDateRange:
                      _period ??
                      DateTimeRange(
                        start: DateTime.parse(rowText(response, 'from')),
                        end: DateTime.parse(rowText(response, 'to')),
                      ),
                );
                if (next != null && mounted) {
                  if (next.duration.inDays > 90) {
                    ScaffoldMessenger.of(this.context).showSnackBar(
                      const SnackBar(content: Text('Select up to 91 days.')),
                    );
                  } else {
                    setState(() => _period = next);
                  }
                }
              },
            ),
          ],
        ),
        if (summary.isEmpty)
          const OpsCard(title: 'No activity for these dates'),
        for (final row in summary)
          OpsCard(
            title: rowText(row, overall ? 'name' : 'day'),
            subtitle: '${row['receipts']} receipts',
            body: overall
                ? [
                    Text('Billed ${npr(rowInt(row, 'billedPaisa'))}'),
                    Text(
                      'Cash ${npr(rowInt(row, 'cashPaisa'))} · electronic ${npr(rowInt(row, 'electronicPaisa'))}',
                    ),
                    Text(
                      'Refunded ${npr(rowInt(row, 'refundedPaisa'))} · deposited ${npr(rowInt(row, 'depositedPaisa'))}',
                    ),
                  ]
                : [
                    Text('Cash sales ${npr(rowInt(row, 'grossPaisa'))}'),
                    Text('Cash refunds ${npr(rowInt(row, 'refundPaisa'))}'),
                    Text('Net ${npr(rowInt(row, 'netPaisa'))}'),
                  ],
          ),
      ];
    },
  );
}
