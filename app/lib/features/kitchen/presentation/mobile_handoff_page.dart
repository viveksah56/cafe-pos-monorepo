import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileHandoffPage extends StatelessWidget {
  const MobileHandoffPage({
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
    title: 'Handoff',
    pollEvery: const Duration(seconds: 6),
    load: () => api.operationList(outlet, '/prep/expo'),
    buildRecords: (actions, records) => [
      if (records.isEmpty) const OpsCard(title: 'No orders awaiting handoff'),
      for (final record in records)
        OpsCard(
          title: 'Order ${record['number']}',
          subtitle:
              record['tableName'] as String? ?? rowText(record, 'channel'),
          body: [
            for (final ticket in objectList(record['tickets']))
              Text('${ticket['station']} · ${ticket['state']}'),
            if (record['restricted'] == true)
              const Text('Some tickets need a station with different access.'),
          ],
          actions: [
            if (record['ready'] == true && actions.can('ticket.advance'))
              FilledButton.tonal(
                onPressed: () => actions.command(
                  title: 'Hand over order',
                  path: "/prep/expo/${rowSlug(record)}/handoff",
                  body: (_) => {
                    'tickets': [
                      for (final ticket in objectList(record['tickets']))
                        if (ticket['state'] == 'ready')
                          {
                            'slug': rowSlug(ticket),
                            'version': ticket['version'],
                          },
                    ],
                  },
                ),
                child: const Text('Hand over order'),
              ),
          ],
        ),
    ],
  );
}
