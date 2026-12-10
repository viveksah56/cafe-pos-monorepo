import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileTransfersPage extends StatelessWidget {
  const MobileTransfersPage({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;

  @override
  Widget build(BuildContext context) => OpsScreen(
    api: api,
    session: session,
    outlet: outlet,
    title: 'Stock transfers',
    load: () => api.operationList(outlet, '/inventory/transfers'),
    buildRecords: (actions, rows) => [
      if (actions.can('stock.transfer.create') &&
          session.outletSlugs.length > 1)
        FilledButton.tonal(
          onPressed: () => actions.open(
            _TransferSetup(api: api, session: session, outlet: outlet),
            reload: true,
          ),
          child: const Text('Create transfer'),
        ),
      if (rows.isEmpty) const OpsCard(title: 'No transfers for this outlet'),
      for (final row in rows) _transferCard(actions, row),
    ],
  );

  Widget _transferCard(OpsActions actions, PosJson row) {
    final source = row['source'] as PosJson;
    final target = row['destination'] as PosJson;
    final outgoing = row['direction'] == 'outgoing';
    final draft = row['status'] == 'draft';
    return OpsCard(
      title: '${source['item']} · ${row['quantity']} ${source['unit']}',
      subtitle: '${source['outlet']} → ${target['outlet']} • ${rowStatus(row)}',
      actions: [
        if (outgoing && draft && actions.can('stock.transfer.dispatch'))
          step(actions, row, 'dispatch', 'Dispatch stock'),
        if (outgoing && draft && actions.can('stock.transfer.create'))
          step(actions, row, 'cancel', 'Cancel draft'),
        if (!outgoing &&
            row['status'] == 'in_transit' &&
            actions.can('stock.transfer.receive'))
          step(actions, row, 'receive', 'Receive stock'),
      ],
    );
  }

  Widget step(OpsActions actions, PosJson row, String action, String label) =>
      OutlinedButton(
        onPressed: () => actions.command(
          title: label,
          path: "/inventory/transfers/${rowSlug(row)}/advance",
          body: (_) => {'expectedVersion': row['version'], 'action': action},
        ),
        child: Text(label),
      );
}

class _TransferSetup extends StatelessWidget {
  const _TransferSetup({
    required this.api,
    required this.session,
    required this.outlet,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;

  @override
  Widget build(BuildContext context) => OpsScreen(
    api: api,
    session: session,
    outlet: outlet,
    title: 'New transfer',
    load: () async {
      final locations = await api.outlets();
      final source = await api.operationList(outlet, '/inventory/items');
      final results = await Future.wait(
        locations.where((entry) => entry.slug != outlet).map((entry) async {
          final target = await api.operationList(
            entry.slug,
            '/inventory/items',
          );
          final pairs = <PosJson>[
            for (final item in source)
              for (final result in target)
                if (rowText(item, 'name').trim().toLowerCase() ==
                        rowText(result, 'name').trim().toLowerCase() &&
                    item['unit'] == result['unit'])
                  {
                    'source': rowSlug(item),
                    'target': rowSlug(result),
                    'label': '${item['name']} (${item['unit']})',
                  },
          ];
          return <String, dynamic>{'name': entry.name, 'pairs': pairs};
        }),
      );
      return results;
    },
    buildRecords: (actions, rows) => [
      if (rows.isEmpty)
        const OpsCard(title: 'No destination outlets available'),
      for (final row in rows)
        OpsCard(
          title: rowText(row, 'name'),
          actions: [
            for (final pair in objectList(row['pairs']))
              OutlinedButton(
                onPressed: () => actions.command(
                  title: 'Create transfer',
                  path: '/inventory/transfers',
                  description: rowText(pair, 'label'),
                  fields: const [
                    OpsField('quantity', 'Quantity', integer: true),
                  ],
                  body: (form) => {
                    'sourceSlug': pair['source'],
                    'destinationSlug': pair['target'],
                    'quantity': int.parse(form['quantity']!),
                  },
                  onSuccess: (_) async {
                    if (context.mounted) Navigator.pop(context);
                  },
                ),
                child: Text(rowText(pair, 'label')),
              ),
            if (objectList(row['pairs']).isEmpty)
              const Text('No matching ingredients in this outlet.'),
          ],
        ),
    ],
  );
}
