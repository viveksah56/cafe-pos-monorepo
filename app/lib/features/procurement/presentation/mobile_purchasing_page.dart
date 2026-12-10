import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobilePurchasingPage extends StatelessWidget {
  const MobilePurchasingPage({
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
    title: 'Purchasing',
    load: () async {
      final result = await Future.wait([
        api.operationList(outlet, '/purchasing/orders'),
        api.operationList(outlet, '/purchasing/suppliers'),
        if (session.can('stock.view') && session.can('purchase.create'))
          api.operationList(outlet, '/inventory/items')
        else
          Future.value(<PosJson>[]),
      ]);
      return [
        {'orders': result[0], 'suppliers': result[1], 'stock': result[2]},
      ];
    },
    buildRecords: (actions, rows) {
      final orders = objectList(rows.single['orders']);
      final suppliers = objectList(rows.single['suppliers']);
      final stock = objectList(rows.single['stock']);
      return [
        Wrap(
          spacing: 8,
          children: [
            if (actions.can('purchase.supplier.manage'))
              OutlinedButton(
                onPressed: () => actions.command(
                  title: 'Add supplier',
                  path: '/purchasing/suppliers',
                  fields: const [
                    OpsField('name', 'Name'),
                    OpsField('contact', 'Contact', required: false),
                  ],
                  body: (form) => {
                    'name': form['name'],
                    if (form['contact']!.isNotEmpty) 'contact': form['contact'],
                  },
                ),
                child: const Text('Add supplier'),
              ),
            if (actions.can('purchase.create'))
              FilledButton.tonal(
                onPressed: suppliers.isEmpty || stock.isEmpty
                    ? null
                    : () => createOrder(actions, suppliers, stock),
                child: const Text('New purchase order'),
              ),
          ],
        ),
        if (orders.isEmpty) const OpsCard(title: 'No purchase orders'),
        for (final order in orders) purchaseCard(actions, order),
        if (suppliers.isNotEmpty)
          Text('Suppliers', style: Theme.of(context).textTheme.titleLarge),
        for (final supplier in suppliers)
          OpsCard(
            title: rowText(supplier, 'name'),
            subtitle: supplier['contact'] as String?,
          ),
      ];
    },
  );

  Widget purchaseCard(OpsActions actions, PosJson order) {
    final lines = objectList(order['lines']);
    final path = "/purchasing/orders/${rowSlug(order)}/advance";
    return OpsCard(
      title: rowText(order, 'supplier'),
      subtitle: rowStatus(order),
      body: [
        for (final line in lines)
          Text(
            '${line['name']} · ${line['receivedQuantity']}/${line['quantity']} ${line['unit']} received',
          ),
        Text(
          'Purchase total ${npr(lines.fold(0, (sum, line) => sum + rowInt(line, 'quantity') * rowInt(line, 'costPaisa')))}',
        ),
      ],
      actions: [
        if (order['status'] == 'draft' && actions.can('purchase.approve'))
          for (final (label, action) in [
            ('Approve', 'approve'),
            ('Cancel draft', 'cancel'),
          ])
            OutlinedButton(
              onPressed: () => actions.command(
                title: label,
                path: path,
                body: (_) => {
                  'expectedVersion': order['version'],
                  'action': action,
                },
              ),
              child: Text(label),
            ),
        if (order['status'] == 'approved' && actions.can('purchase.receive'))
          FilledButton.tonal(
            onPressed: () => receive(actions, order, lines, path),
            child: const Text('Receive stock'),
          ),
      ],
    );
  }

  void receive(
    OpsActions actions,
    PosJson order,
    List<PosJson> lines,
    String path,
  ) {
    final pending = lines
        .where(
          (line) => rowInt(line, 'receivedQuantity') < rowInt(line, 'quantity'),
        )
        .toList();
    actions.command(
      title: 'Receive stock',
      path: path,
      description: 'Enter the quantity received in this delivery.',
      fields: [
        for (final line in pending)
          OpsField(
            rowText(line, 'stockSlug'),
            '${line['name']} (${rowInt(line, 'quantity') - rowInt(line, 'receivedQuantity')} outstanding)',
            integer: true,
            initial: '0',
          ),
      ],
      body: (form) {
        final items = [
          for (final line in pending)
            if (int.parse(form[rowText(line, 'stockSlug')]!) case final quantity
                when quantity > 0)
              {'stockSlug': line['stockSlug'], 'quantity': quantity},
        ];
        if (items.isEmpty) {
          throw const CafeApiException('Enter at least one received quantity.');
        }
        return {
          'expectedVersion': order['version'],
          'action': 'receive',
          'lines': items,
        };
      },
    );
  }

  void createOrder(
    OpsActions actions,
    List<PosJson> suppliers,
    List<PosJson> stock,
  ) {
    actions.command(
      title: 'Create purchase order',
      path: '/purchasing/orders',
      description:
          'Enter a quantity and unit cost for each ingredient to include.',
      fields: [
        OpsField('supplier', 'Supplier', options: choices(suppliers, 'name')),
        const OpsField('note', 'Note', required: false),
        for (final item in stock) ...[
          OpsField(
            '${rowSlug(item)}:quantity',
            '${item['name']} quantity',
            integer: true,
            initial: '0',
          ),
          OpsField(
            '${rowSlug(item)}:cost',
            '${item['name']} unit cost (NPR)',
            money: true,
            required: false,
          ),
        ],
      ],
      body: (form) {
        final lines = <PosJson>[];
        for (final item in stock) {
          final slug = rowSlug(item);
          final quantity = int.parse(form['$slug:quantity']!);
          if (quantity <= 0) continue;
          final cost = parsePaisa(form['$slug:cost']!);
          if (cost == null) {
            throw CafeApiException('Enter the unit cost for ${item['name']}.');
          }
          lines.add({
            'stockSlug': slug,
            'quantity': quantity,
            'costPaisa': cost,
          });
        }
        if (lines.isEmpty) {
          throw const CafeApiException(
            'Enter at least one ingredient quantity.',
          );
        }
        return {
          'supplierSlug': form['supplier'],
          if (form['note']!.isNotEmpty) 'note': form['note'],
          'lines': lines,
        };
      },
    );
  }
}
