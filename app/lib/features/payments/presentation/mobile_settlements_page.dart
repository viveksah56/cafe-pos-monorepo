import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileSettlementsPage extends StatefulWidget {
  const MobileSettlementsPage({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
    required this.businessDate,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;
  final String businessDate;

  @override
  State<MobileSettlementsPage> createState() => _MobileSettlementsPageState();
}

class _MobileSettlementsPageState extends State<MobileSettlementsPage> {
  String _method = 'card_terminal';
  final _selected = <String>{};

  @override
  Widget build(BuildContext context) => OpsScreen(
    key: ValueKey(_method),
    api: widget.api,
    session: widget.session,
    outlet: widget.outlet,
    title: 'Settlements',
    load: () async {
      final result = await Future.wait<Object>([
        widget.api.operationList(widget.outlet, '/billing/settlements'),
        widget.api.operationRead(
          widget.outlet,
          '/billing/settlements/unmatched?method=$_method',
        ),
      ]);
      return [
        {'history': result[0], 'unmatched': result[1]},
      ];
    },
    buildRecords: (actions, rows) {
      final unmatched = rows.single['unmatched'] as PosJson;
      final tenders = objectList(unmatched['tenders']);
      final refunds = objectList(unmatched['refunds']);
      final picked = tenders
          .where((row) => _selected.contains(rowSlug(row)))
          .toList();
      final returned = refunds
          .where((row) => _selected.contains(rowSlug(row)))
          .toList();
      return [
        DropdownButtonFormField<String>(
          initialValue: _method,
          decoration: const InputDecoration(labelText: 'Payment method'),
          items: [
            for (final method in settlementMethods)
              DropdownMenuItem(
                value: method,
                child: Text(paymentMethodLabels[method]!),
              ),
          ],
          onChanged: (method) {
            if (method != null) {
              setState(() {
                _method = method;
                _selected.clear();
              });
            }
          },
        ),
        FilledButton.tonal(
          onPressed: picked.isEmpty
              ? null
              : () => reconcile(actions, picked, returned),
          child: const Text('Reconcile deposit'),
        ),
        group('Unmatched payments', tenders),
        group('Unmatched refunds', refunds),
        Text(
          'Reconciled deposits',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        for (final row in objectList(rows.single['history']))
          OpsCard(
            title: rowText(row, 'depositReference'),
            subtitle:
                '${row['settlementDate']} • ${paymentMethodLabels[row['method']]}',
            body: [
              Text('Deposit ${npr(rowInt(row, 'netPaisa'))}'),
              Text('Fees ${npr(rowInt(row, 'feePaisa'))}'),
            ],
          ),
      ];
    },
  );

  Widget group(String label, List<PosJson> rows) => OpsCard(
    title: label,
    body: [
      if (rows.isEmpty) const Text('No unmatched entries'),
      for (final row in rows)
        CheckboxListTile(
          contentPadding: EdgeInsets.zero,
          title: Text('${row['reference']}'),
          subtitle: Text('${npr(rowInt(row, 'amountPaisa'))} • ${row['date']}'),
          value: _selected.contains(rowSlug(row)),
          onChanged: (value) => setState(() {
            if (value == true) {
              _selected.add(rowSlug(row));
            } else {
              _selected.remove(rowSlug(row));
            }
          }),
        ),
    ],
  );

  void reconcile(
    OpsActions actions,
    List<PosJson> payments,
    List<PosJson> refunds,
  ) {
    actions.command(
      title: 'Reconcile deposit',
      path: '/billing/settlements',
      description:
          '${payments.length} payments and ${refunds.length} refunds selected.',
      fields: [
        const OpsField('reference', 'Deposit reference'),
        OpsField(
          'date',
          'Deposit date YYYY-MM-DD',
          initial: widget.businessDate,
        ),
        const OpsField(
          'fee',
          'Provider fees (NPR)',
          money: true,
          initial: '0.00',
        ),
        const OpsField('net', 'Actual deposited (NPR)', money: true),
      ],
      body: (form) => {
        'method': _method,
        'depositReference': form['reference'],
        'settlementDate': form['date'],
        'tenderSlugs': payments.map(rowSlug).toList(),
        'refundSlugs': refunds.map(rowSlug).toList(),
        'feePaisa': parsePaisa(form['fee']!),
        'netPaisa': parsePaisa(form['net']!),
      },
      onSuccess: (_) async {
        if (mounted) setState(_selected.clear);
      },
    );
  }
}
