import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileDaybookPage extends StatefulWidget {
  const MobileDaybookPage({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;

  @override
  State<MobileDaybookPage> createState() => _MobileDaybookPageState();
}

class _MobileDaybookPageState extends State<MobileDaybookPage> {
  String? _registerSlug;

  Future<List<PosJson>> _load() async {
    final responses = await Future.wait([
      widget.api.operationRead(widget.outlet, '/counter/daybook'),
      widget.api.operationList(widget.outlet, '/counter/registers'),
    ]);
    final book = responses[0] as PosJson;
    final registers = responses[1] as List<PosJson>;
    final slug = registers.any((entry) => rowSlug(entry) == _registerSlug)
        ? _registerSlug
        : registers.firstOrNull?['slug'] as String?;
    final drawers = slug == null
        ? const <PosJson>[]
        : await widget.api.operationList(
            widget.outlet,
            '/counter/drawers?registerSlug=${Uri.encodeQueryComponent(slug)}',
          );
    return [
      {
        'daybook': book,
        'registers': registers,
        'selected': slug,
        'drawer': drawers.firstOrNull,
      },
    ];
  }

  @override
  Widget build(BuildContext context) => OpsScreen(
    key: ValueKey(_registerSlug),
    api: widget.api,
    session: widget.session,
    outlet: widget.outlet,
    title: 'Daybook and drawer',
    load: _load,
    buildRecords: (actions, rows) {
      final snapshot = rows.single;
      final book = snapshot['daybook'] as PosJson;
      final registers = objectList(snapshot['registers']);
      final drawer = snapshot['drawer'] as PosJson?;
      final tenders = objectList(book['tenders']);
      return [
        OpsCard(
          title: 'Payment summary',
          subtitle: 'Business date ${book['businessDate']}',
          body: [
            if (tenders.isEmpty)
              const Text('No payments recorded for this date.'),
            for (final row in tenders) ...[
              const Divider(),
              Text(
                paymentMethodLabels[row['method']] ?? '${row['method']}',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              Text(
                'Confirmed ${npr(rowInt(row, 'confirmedPaisa'))} · '
                'Pending ${npr(rowInt(row, 'pendingPaisa'))}',
              ),
              Text(
                'Refunds ${npr(rowInt(row, 'refundedPaisa'))} · '
                'Net ${npr(rowInt(row, 'netPaisa'))}',
              ),
            ],
          ],
        ),
        if (registers.length > 1)
          DropdownButtonFormField<String>(
            initialValue: snapshot['selected'] as String?,
            decoration: const InputDecoration(labelText: 'Register'),
            isExpanded: true,
            items: [
              for (final register in registers)
                DropdownMenuItem(
                  value: rowSlug(register),
                  child: Text(rowText(register, 'name')),
                ),
            ],
            onChanged: (slug) => setState(() => _registerSlug = slug),
          ),
        if (drawer == null)
          const OpsCard(title: 'No drawer recorded for this register'),
        if (snapshot['selected'] case final String registerSlug)
          if (actions.can('drawer.open') &&
              (drawer == null || drawer['status'] == 'closed'))
            FilledButton.tonal(
              onPressed: () => actions.command(
                title: 'Open drawer',
                path: '/counter/registers/$registerSlug/open',
                fields: const [
                  OpsField('amount', 'Opening cash (NPR)', money: true),
                ],
                body: (values) => {
                  'openingFloatPaisa': parsePaisa(values['amount']!),
                },
              ),
              child: const Text('Open drawer'),
            ),
        if (drawer != null) ...[
          OpsCard(
            title: rowText(drawer, 'registerName'),
            subtitle: '${rowStatus(drawer)} · ${drawer['businessDate']}',
            body: [
              Text(
                'Opening float · ${npr(rowInt(drawer, 'openingFloatPaisa'))}',
              ),
              Text('Expected cash · ${npr(rowInt(drawer, 'expectedPaisa'))}'),
              if (drawer['countedPaisa'] is int)
                Text('Counted cash · ${npr(rowInt(drawer, 'countedPaisa'))}'),
              if (drawer['variancePaisa'] is int)
                Text('Variance · ${npr(rowInt(drawer, 'variancePaisa'))}'),
            ],
            actions: [
              if (drawer['status'] == 'open' && actions.can('drawer.move_cash'))
                OutlinedButton(
                  onPressed: () => actions.command(
                    title: 'Cash in or out',
                    path: "/counter/drawers/${rowSlug(drawer)}/movements",
                    fields: const [
                      OpsField(
                        'direction',
                        'Direction',
                        options: {'in': 'Cash in', 'out': 'Cash out'},
                      ),
                      OpsField('amount', 'Amount (NPR)', money: true),
                      OpsField('reason', 'Reason'),
                    ],
                    body: (values) => {
                      'expectedVersion': drawer['version'],
                      'amountPaisa': parsePaisa(values['amount']!),
                      'direction': values['direction'],
                      'reason': values['reason'],
                    },
                  ),
                  child: const Text('Cash in or out'),
                ),
              if (actions.can('drawer.close') &&
                  (drawer['status'] == 'open' ||
                      (drawer['status'] == 'review' &&
                          actions.can('approval.decide'))))
                FilledButton(
                  onPressed: () => actions.command(
                    title: 'Count cash and close',
                    description:
                        'Expected ${npr(rowInt(drawer, 'expectedPaisa'))}. Enter a reason if there is a variance.',
                    path: "/counter/drawers/${rowSlug(drawer)}/close",
                    fields: [
                      OpsField(
                        'counted',
                        'Counted cash (NPR)',
                        money: true,
                        initial: drawer['countedPaisa'] == null
                            ? ''
                            : cashField(rowInt(drawer, 'countedPaisa')),
                      ),
                      const OpsField(
                        'reason',
                        'Variance reason',
                        required: false,
                      ),
                    ],
                    body: (values) => {
                      'expectedVersion': drawer['version'],
                      'countedPaisa': parsePaisa(values['counted']!),
                      if (values['reason']?.isNotEmpty == true)
                        'reason': values['reason'],
                    },
                  ),
                  child: const Text('Count cash and close'),
                ),
            ],
          ),
          OpsCard(
            title: 'Cash movement ledger',
            body: [
              if (objectList(drawer['movements']).isEmpty)
                const Text('No movements on this drawer.'),
              for (final move in objectList(drawer['movements']))
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(rowText(move, 'reason')),
                  subtitle: Text(rowText(move, 'createdAt')),
                  trailing: Text(npr(rowInt(move, 'amountPaisa'))),
                ),
            ],
          ),
        ],
      ];
    },
  );
}
