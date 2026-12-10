import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/devices/presentation/printer_settings_page.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileEquipmentPage extends StatelessWidget {
  const MobileEquipmentPage({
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
    title: 'Equipment',
    load: () async {
      final result = await Future.wait([
        api.operationList(outlet, '/equipment/registers'),
        api.operationList(outlet, '/prep/stations'),
        if (session.can('device.enroll'))
          api.operationList(outlet, '/equipment/devices')
        else
          Future.value(<PosJson>[]),
      ]);
      return [
        {'registers': result[0], 'stations': result[1], 'devices': result[2]},
      ];
    },
    buildRecords: (actions, rows) {
      final registers = objectList(rows.single['registers']);
      final stations = objectList(rows.single['stations']);
      final devices = objectList(rows.single['devices']);
      return [
        if (session.businessSlug case final String businessSlug)
          OpsCard(
            title: 'Thermal printers',
            actions: [
              OutlinedButton(
                onPressed: () => actions.open(
                  PrinterSettingsPage(
                    businessSlug: businessSlug,
                    outletSlug: outlet,
                  ),
                ),
                child: const Text('Manage printers'),
              ),
            ],
          ),
        OpsCard(
          title: 'Registers',
          body: [
            for (final row in registers)
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(rowText(row, 'name')),
                trailing: TextButton(
                  onPressed: () => rename(actions, row, '/equipment/registers'),
                  child: const Text('Rename'),
                ),
              ),
          ],
          actions: [
            OutlinedButton(
              onPressed: () => actions.command(
                title: 'Add register',
                path: '/equipment/registers',
                fields: const [OpsField('name', 'Register name')],
                body: (form) => {'name': form['name']},
              ),
              child: const Text('Add register'),
            ),
          ],
        ),
        OpsCard(
          title: 'Preparation stations',
          body: [
            for (final row in stations)
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(rowText(row, 'name')),
                subtitle: Text(rowText(row, 'kind')),
                trailing: actions.can('station.manage')
                    ? TextButton(
                        onPressed: () =>
                            rename(actions, row, '/equipment/stations'),
                        child: const Text('Rename'),
                      )
                    : null,
              ),
          ],
          actions: [
            if (actions.can('station.manage'))
              OutlinedButton(
                onPressed: () => actions.command(
                  title: 'Add station',
                  path: '/equipment/stations',
                  fields: const [
                    OpsField('name', 'Name'),
                    OpsField(
                      'kind',
                      'Station type',
                      options: {'bar': 'Bar', 'kitchen': 'Kitchen'},
                    ),
                  ],
                  body: (form) => {'name': form['name'], 'kind': form['kind']},
                ),
                child: const Text('Add station'),
              ),
          ],
        ),
        if (actions.can('device.enroll')) ...[
          OpsCard(
            title: 'Device enrollment',
            actions: [
              for (final (kind, label) in [
                ('register', 'Register'),
                ('printer', 'Printer'),
                ('kds', 'Kitchen display'),
              ])
                OutlinedButton(
                  onPressed: kind == 'kds' && stations.isEmpty
                      ? null
                      : () => enroll(actions, stations, kind, label),
                  child: Text(label),
                ),
            ],
          ),
          for (final device in devices)
            OpsCard(
              title: rowText(device, 'label'),
              subtitle: '${device['kind']} • ${rowStatus(device)}',
              actions: [
                if (device['status'] != 'revoked')
                  OutlinedButton(
                    onPressed: () => actions.command(
                      title: 'Revoke device',
                      path: "/devices/${rowSlug(device)}",
                      method: 'DELETE',
                      description: 'Remove API access for ${device['label']}.',
                    ),
                    child: const Text('Revoke access'),
                  ),
              ],
            ),
        ],
      ];
    },
  );

  void rename(OpsActions actions, PosJson row, String root) {
    actions.command(
      title: 'Rename',
      path: '$root/${rowSlug(row)}',
      method: 'PATCH',
      fields: [OpsField('name', 'Name', initial: rowText(row, 'name'))],
      body: (form) => {'name': form['name']},
    );
  }

  void enroll(
    OpsActions actions,
    List<PosJson> stations,
    String kind,
    String label,
  ) {
    actions.command(
      title: 'Enroll $label',
      path: '/device-enrollments',
      fields: [
        const OpsField('name', 'Device name'),
        if (kind == 'kds')
          OpsField('station', 'Station', options: choices(stations, 'name')),
      ],
      body: (form) => {
        'name': form['name'],
        'kind': kind,
        if (kind == 'kds') 'stationSlug': form['station'],
      },
      onSuccess: (row) {
        final code = rowText(row, 'enrollmentCode');
        return actions.info(
          'Enrollment code',
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SelectableText(code),
              Text('Expires ${row['expiresAt']}'),
              TextButton.icon(
                onPressed: () => Clipboard.setData(ClipboardData(text: code)),
                icon: const Icon(Icons.copy),
                label: const Text('Copy code'),
              ),
            ],
          ),
        );
      },
    );
  }
}
