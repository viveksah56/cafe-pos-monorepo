import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileInventoryPage extends StatelessWidget {
  const MobileInventoryPage({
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
    title: 'Inventory',
    load: () async {
      final items = await api.operationList(outlet, '/inventory/items');
      final recipes = session.can('stock.recipe.manage')
          ? await api.operationList(outlet, '/inventory/recipes')
          : <PosJson>[];
      return [
        {'items': items, 'recipes': recipes},
      ];
    },
    buildRecords: (actions, rows) {
      final items = objectList(rows.single['items']);
      final recipes = objectList(rows.single['recipes']);
      return [
        if (actions.can('stock.manage'))
          FilledButton.tonalIcon(
            icon: const Icon(Icons.add),
            label: const Text('Add ingredient'),
            onPressed: () => actions.command(
              title: 'Add ingredient',
              path: '/inventory/items',
              fields: const [
                OpsField('name', 'Ingredient name'),
                OpsField('unit', 'Unit (g, ml, each)'),
                OpsField(
                  'threshold',
                  'Reorder threshold',
                  integer: true,
                  initial: '0',
                ),
              ],
              body: (form) => {
                'name': form['name'],
                'unit': form['unit'],
                'threshold': int.parse(form['threshold']!),
              },
            ),
          ),
        if (items.isEmpty)
          const OpsCard(title: 'No ingredients at this outlet'),
        for (final item in items)
          OpsCard(
            title: rowText(item, 'name'),
            subtitle:
                '${item['quantity']} ${item['unit']} on hand • reorder at ${item['threshold']}',
            body: [if (item['low'] == true) const Text('Low stock')],
            actions: [
              TextButton(
                onPressed: () => actions.open(
                  OpsScreen(
                    api: api,
                    session: session,
                    outlet: outlet,
                    title: '${item['name']} history',
                    load: () => api.operationList(
                      outlet,
                      "/inventory/items/${rowSlug(item)}/movements",
                    ),
                    buildRecords: (_, movements) => [
                      if (movements.isEmpty)
                        const OpsCard(title: 'No stock movements'),
                      for (final movement in movements)
                        OpsCard(
                          title: rowText(movement, 'reason'),
                          subtitle:
                              '${movement['change']} ${item['unit']} • ${movement['createdAt']}',
                        ),
                    ],
                  ),
                ),
                child: const Text('History'),
              ),
              if (actions.can('stock.count'))
                OutlinedButton(
                  onPressed: () => move(actions, item, 'count', 'Record count'),
                  child: const Text('Count'),
                ),
              if (actions.can('purchase.receive'))
                OutlinedButton(
                  onPressed: () =>
                      move(actions, item, 'receive', 'Receive stock'),
                  child: const Text('Receive'),
                ),
              if (actions.can('stock.waste'))
                OutlinedButton(
                  onPressed: () => move(actions, item, 'waste', 'Record waste'),
                  child: const Text('Waste'),
                ),
            ],
          ),
        if (actions.can('stock.recipe.manage')) ...[
          Text('Recipes', style: Theme.of(context).textTheme.titleLarge),
          for (final recipe in recipes)
            OpsCard(
              title: rowText(recipe, 'name'),
              subtitle:
                  '${objectList(recipe['ingredients']).length} ingredients per serving',
              actions: [
                OutlinedButton(
                  onPressed: items.isEmpty
                      ? null
                      : () => editRecipe(actions, recipe, items),
                  child: const Text('Edit recipe'),
                ),
              ],
            ),
        ],
      ];
    },
  );

  void move(OpsActions actions, PosJson item, String kind, String label) {
    actions.command(
      title: label,
      path: "/inventory/items/${rowSlug(item)}/movements",
      description:
          '${item['name']} currently has ${item['quantity']} ${item['unit']}.',
      fields: [
        OpsField(
          'quantity',
          'Quantity (${item['unit']})',
          integer: true,
          initial: kind == 'count' ? '${item['quantity']}' : '',
        ),
        const OpsField('reason', 'Reason'),
      ],
      body: (form) => {
        'expectedVersion': item['version'],
        'action': kind,
        'quantity': int.parse(form['quantity']!),
        'reason': form['reason'],
      },
    );
  }

  void editRecipe(OpsActions actions, PosJson recipe, List<PosJson> items) {
    final previous = {
      for (final row in objectList(recipe['ingredients']))
        row['stockSlug']: row['quantity'],
    };
    actions.command(
      title: 'Save recipe',
      path: "/inventory/recipes/${rowSlug(recipe)}",
      method: 'PUT',
      description: 'Enter units per serving. A zero removes the ingredient.',
      fields: [
        for (final item in items)
          OpsField(
            rowSlug(item),
            '${item['name']} (${item['unit']})',
            integer: true,
            initial: '${previous[rowSlug(item)] ?? 0}',
          ),
      ],
      body: (form) => {
        'ingredients': [
          for (final item in items)
            if (int.parse(form[rowSlug(item)]!) case final amount
                when amount > 0)
              {'stockSlug': rowSlug(item), 'quantity': amount},
        ],
      },
    );
  }
}
