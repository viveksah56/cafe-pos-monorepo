import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileMenuPage extends StatelessWidget {
  const MobileMenuPage({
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
    title: 'Outlet menu',
    load: () async {
      final result = await Future.wait([
        api.operationList(outlet, '/counter/menu?includeUnavailable=true'),
        if (session.can('station.view') && session.can('catalog.manage'))
          api.operationList(outlet, '/prep/stations')
        else
          Future.value(<PosJson>[]),
      ]);
      return [
        {'menu': result[0], 'stations': result[1]},
      ];
    },
    buildRecords: (actions, rows) {
      final items = objectList(rows.single['menu']);
      final stations = objectList(rows.single['stations']);
      return [
        if (actions.can('catalog.manage'))
          FilledButton.tonal(
            onPressed: stations.isEmpty ? null : () => add(actions, stations),
            child: const Text('Add menu item'),
          ),
        if (items.isEmpty) const OpsCard(title: 'No menu items'),
        for (final item in items)
          OpsCard(
            title: rowText(item, 'name'),
            subtitle:
                '${item['category']} • ${npr(rowInt(item, 'basePricePaisa'))}',
            body: [
              for (final row in objectList(item['variants']))
                Text(
                  'Variant ${row['name']} · ${npr(rowInt(row, 'pricePaisa'))}',
                ),
              for (final row in objectList(item['modifiers']))
                Text(
                  'Modifier ${row['name']} · ${npr(rowInt(row, 'pricePaisa'))}',
                ),
            ],
            actions: [
              OutlinedButton(
                onPressed: () => actions.command(
                  title: item['available'] == true
                      ? 'Mark sold out'
                      : 'Restore availability',
                  path: "/counter/menu/${rowSlug(item)}",
                  method: 'PATCH',
                  body: (_) => {'available': item['available'] != true},
                ),
                child: Text(
                  item['available'] == true
                      ? 'Mark sold out'
                      : 'Restore availability',
                ),
              ),
            ],
          ),
      ];
    },
  );

  void add(OpsActions actions, List<PosJson> stations) {
    actions.command(
      title: 'Add menu item',
      path: '/counter/menu',
      fields: [
        const OpsField('name', 'Name'),
        const OpsField('category', 'Category'),
        OpsField(
          'station',
          'Preparation station',
          options: choices(stations, 'name'),
        ),
        const OpsField('price', 'Base price (NPR)', money: true),
        const OpsField('variant', 'Variant name', required: false),
        const OpsField(
          'variantPrice',
          'Variant price (NPR)',
          money: true,
          required: false,
        ),
        const OpsField('modifier', 'Modifier name', required: false),
        const OpsField(
          'modifierPrice',
          'Modifier price (NPR)',
          money: true,
          required: false,
        ),
      ],
      body: (form) {
        List<PosJson> option(String key) {
          final name = form[key]!;
          final price = parsePaisa(form['${key}Price']!);
          if (name.isEmpty && price == null) return [];
          if (name.isEmpty || price == null) {
            throw CafeApiException('Enter both the $key name and price.');
          }
          return [
            {'name': name, 'pricePaisa': price},
          ];
        }

        return {
          'name': form['name'],
          'category': form['category'],
          'stationSlug': form['station'],
          'basePricePaisa': parsePaisa(form['price']!),
          'variants': option('variant'),
          'modifiers': option('modifier'),
        };
      },
    );
  }
}
