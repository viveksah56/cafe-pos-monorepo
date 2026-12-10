import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';

import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class PlatformPage extends StatelessWidget {
  const PlatformPage({super.key, required this.api, required this.session});
  final CafeApi api;
  final StaffSession session;

  @override
  Widget build(BuildContext context) => OpsScreen(
    api: api,
    session: session,
    title: 'Platform overview',
    load: () async => [await api.staffRead('/platform/overview')],
    buildRecords: (actions, records) {
      final overview = records.single;
      final metrics = overview['metrics'] as PosJson;
      return [
        OpsCard(
          title: 'Platform activity',
          body: [
            Text(
              '${metrics['activeTenants']} active · ${metrics['suspendedTenants']} suspended businesses',
            ),
            Text(
              '${metrics['totalOutlets']} outlets · ${metrics['activeUsers']} active staff',
            ),
            Text(
              '${metrics['activeOrders']} active orders · ${metrics['totalReceipts']} receipts',
            ),
            Text('Gross volume · ${npr(rowInt(metrics, 'grossVolumePaisa'))}'),
          ],
        ),
        if (objectList(overview['tenants']).isEmpty)
          const OpsCard(title: 'No businesses'),
        for (final tenant in objectList(overview['tenants']))
          OpsCard(
            title: rowText(tenant, 'name'),
            subtitle:
                '${rowStatus(tenant)} · ${tenant['outlets']} outlets · ${tenant['users']} staff',
            body: [
              if (tenant['supportEmail'] case final String email)
                SelectableText(email),
            ],
            actions: [
              if (rowSlug(tenant) != session.businessSlug)
                OutlinedButton(
                  onPressed: () => actions.command(
                    title: tenant['status'] == 'active'
                        ? 'Suspend business'
                        : 'Reactivate business',
                    description: tenant['status'] == 'active'
                        ? 'Suspending ${tenant['name']} blocks staff access until it is reactivated.'
                        : 'Restore staff access for ${tenant['name']}.',
                    method: 'PATCH',
                    path: '/platform/businesses/${rowSlug(tenant)}/status',
                    body: (_) => {
                      'status': tenant['status'] == 'active'
                          ? 'suspended'
                          : 'active',
                    },
                  ),
                  child: Text(
                    tenant['status'] == 'active' ? 'Suspend' : 'Reactivate',
                  ),
                ),
            ],
          ),
      ];
    },
  );
}
