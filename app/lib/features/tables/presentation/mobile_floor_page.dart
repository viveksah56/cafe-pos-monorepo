import 'package:cafepos_mobile/features/pos/data/models/counter_models.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_qr.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/pos/presentation/widgets/counter_item_form.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_billing_page.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileFloorPage extends StatelessWidget {
  const MobileFloorPage({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;

  Future<List<PosJson>> load() =>
      Future.wait([
        api.operationList(outlet, '/floor/tables'),
        if (session.can('reservations.read'))
          api.operationList(outlet, '/floor/reservations')
        else
          Future.value(<PosJson>[]),
        if (session.can('order.accept') && session.can('reservations.read'))
          api.operationList(outlet, '/floor/guest-orders')
        else
          Future.value(<PosJson>[]),
      ]).then(
        (results) => [
          {
            'tables': results[0],
            'reservations': results[1],
            'requests': results[2],
          },
        ],
      );

  @override
  Widget build(BuildContext context) => OpsScreen(
    api: api,
    session: session,
    outlet: outlet,
    title: 'Dining floor',
    pollEvery: const Duration(seconds: 12),
    load: load,
    buildRecords: (actions, rows) {
      final floor = rows.single;
      final tables = objectList(floor['tables']);
      final reservations = objectList(floor['reservations']);
      final requests = objectList(floor['requests']);
      return [
        Wrap(
          spacing: 8,
          children: [
            if (actions.can('floor.manage'))
              FilledButton.tonalIcon(
                icon: const Icon(Icons.add),
                label: const Text('Add table'),
                onPressed: () => actions.command(
                  title: 'Add table',
                  path: '/floor/tables',
                  fields: const [
                    OpsField('name', 'Table name'),
                    OpsField('seats', 'Number of seats', integer: true),
                  ],
                  body: (form) => {
                    'name': form['name'],
                    'seats': int.parse(form['seats']!),
                  },
                ),
              ),
            if (tables.isNotEmpty && actions.can('reservations.manage'))
              OutlinedButton(
                onPressed: () => book(actions, tables),
                child: const Text('Book reservation'),
              ),
          ],
        ),
        if (tables.isEmpty) const OpsCard(title: 'No tables configured'),
        for (final table in tables) tableCard(actions, table, tables),
        if (actions.can('reservations.read')) ...[
          section(context, 'Upcoming reservations'),
          if (reservations.isEmpty) const Text('No upcoming reservations.'),
          for (final visit in reservations)
            reservationCard(actions, visit, tables),
        ],
        if (actions.can('order.accept') &&
            actions.can('reservations.read')) ...[
          section(context, 'Guest requests'),
          if (requests.isEmpty) const Text('No requests awaiting review.'),
          for (final request in requests)
            OpsCard(
              title:
                  '${request['tableName']} • ${npr(rowInt(request, 'totalPaisa'))}',
              subtitle: '${objectList(request['items']).length} order lines',
              actions: [
                for (final (action, label) in [
                  ('accept', 'Accept request'),
                  ('reject', 'Decline request'),
                ])
                  OutlinedButton(
                    onPressed: () => actions.command(
                      title: label,
                      path: "/floor/guest-orders/${rowSlug(request)}/resolve",
                      body: (_) => {'action': action},
                    ),
                    child: Text(label),
                  ),
              ],
            ),
        ],
      ];
    },
  );

  Widget tableCard(OpsActions actions, PosJson table, List<PosJson> tables) {
    final size = rowInt(table, 'partySize');
    final slug = rowSlug(table);
    final path = '/floor/tables/$slug';
    final rounds = objectList(table['rounds']);
    final targets = tables
        .where(
          (row) =>
              rowInt(row, 'partySize') == 0 && rowInt(row, 'seats') >= size,
        )
        .toList();
    return OpsCard(
      title: rowText(table, 'name'),
      subtitle: size > 0 ? '$size seated' : '${table['seats']} seats available',
      body: [
        for (final round in rounds)
          OpsCard(
            title:
                'Round ${round['number']} • ${npr(rowInt(round, 'totalPaisa'))}',
            subtitle: rowStatus(round),
            body: [
              for (final line in objectList(round['items']))
                Text('${line['quantity']} × ${line['name']}'),
            ],
            actions: [
              if (actions.can('bill.view') &&
                  (round['billingStarted'] == true ||
                      actions.can('bill.create')))
                OutlinedButton(
                  onPressed: () => actions.open(
                    MobileBillingPage(
                      api: api,
                      session: session,
                      outlet: outlet,
                      orderSlug: rowSlug(round),
                    ),
                    reload: true,
                  ),
                  child: const Text('Billing'),
                ),
              if (actions.can('order.void') &&
                  round['billingStarted'] != true &&
                  round['status'] == 'accepted')
                TextButton(
                  onPressed: () => actions.command(
                    title: 'Void unpaid round',
                    path: "/floor/orders/${rowSlug(round)}/void",
                    fields: const [OpsField('reason', 'Reason')],
                    body: (values) => {'reason': values['reason']},
                  ),
                  child: const Text('Void'),
                ),
            ],
          ),
      ],
      actions: [
        if (size == 0 && actions.can('floor.seat'))
          FilledButton.tonal(
            onPressed: () => seat(actions, table),
            child: const Text('Seat party'),
          ),
        if (size > 0 &&
            actions.can('order.create') &&
            actions.can('order.send'))
          FilledButton.tonal(
            onPressed: () => actions.open(
              _RoundPage(
                api: api,
                session: session,
                outlet: outlet,
                table: table,
              ),
              reload: true,
            ),
            child: const Text('Add round'),
          ),
        if (size > 0 && actions.can('floor.qr.manage'))
          OutlinedButton(
            onPressed: () => actions.command(
              title: 'Generate table menu QR',
              path: '$path/menu-link',
              description: 'Share this menu link with the seated party.',
              body: (_) => {'expectedVersion': table['version']},
              onSuccess: (response) async {
                final link =
                    '${api.publicOrigin}/guest/menu#${response['token']}';
                await actions.info(
                  'Table menu QR',
                  Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      CafeQr(value: link, label: 'Scan to open the table menu'),
                      const SizedBox(height: 10),
                      const Text(
                        'Guests can scan this QR to order from their phone.',
                      ),
                      const SizedBox(height: 8),
                      SelectableText(link),
                      TextButton.icon(
                        onPressed: () =>
                            Clipboard.setData(ClipboardData(text: link)),
                        icon: const Icon(Icons.copy),
                        label: const Text('Copy link'),
                      ),
                    ],
                  ),
                );
              },
            ),
            child: const Text('Table menu QR'),
          ),
        if (size > 0 && actions.can('floor.move') && targets.isNotEmpty)
          OutlinedButton(
            onPressed: () => actions.command(
              title: 'Move party',
              path: '$path/move',
              fields: [
                OpsField(
                  'target',
                  'Destination table',
                  options: choices(targets, 'name'),
                ),
              ],
              body: (values) {
                final target = targets.firstWhere(
                  (row) => rowSlug(row) == values['target'],
                );
                return {
                  'expectedVersion': table['version'],
                  'destinationSlug': rowSlug(target),
                  'destinationVersion': target['version'],
                };
              },
            ),
            child: const Text('Move party'),
          ),
        if (size > 0 && rounds.isEmpty && actions.can('floor.close'))
          OutlinedButton(
            onPressed: () => actions.command(
              title: 'Release table',
              path: '$path/release',
              body: (_) => {'expectedVersion': table['version']},
            ),
            child: const Text('Release'),
          ),
      ],
    );
  }

  Widget reservationCard(
    OpsActions actions,
    PosJson visit,
    List<PosJson> tables,
  ) {
    final table = tables
        .where((row) => rowSlug(row) == visit['tableSlug'])
        .firstOrNull;
    final starts = DateTime.parse(rowText(visit, 'startsAt')).toLocal();
    return OpsCard(
      title: rowText(visit, 'guestName'),
      subtitle:
          '${table?['name'] ?? 'Table'} • ${visit['partySize']} guests • ${starts.toString().substring(0, 16)}',
      actions: [
        if (actions.can('floor.seat') &&
            table != null &&
            table['partySize'] == 0)
          FilledButton.tonal(
            onPressed: () => seat(actions, table, visit),
            child: const Text('Seat booking'),
          ),
        if (actions.can('reservations.manage'))
          OutlinedButton(
            onPressed: () => actions.command(
              title: 'Cancel booking',
              path: "/floor/reservations/${rowSlug(visit)}/cancel",
            ),
            child: const Text('Cancel booking'),
          ),
      ],
    );
  }

  void seat(OpsActions actions, PosJson table, [PosJson? reservation]) {
    actions.command(
      title: 'Seat party',
      path: "/floor/tables/${rowSlug(table)}/seat",
      fields: [
        OpsField(
          'party',
          'Guest count',
          integer: true,
          initial: '${reservation?['partySize'] ?? 1}',
        ),
      ],
      body: (values) => {
        'expectedVersion': table['version'],
        'partySize': int.parse(values['party']!),
        if (reservation != null) 'reservationSlug': rowSlug(reservation),
      },
    );
  }

  void book(OpsActions actions, List<PosJson> tables) {
    final next = DateTime.now().add(const Duration(hours: 1));
    actions.command(
      title: 'Book reservation',
      path: '/floor/reservations',
      description: 'Enter the time in this device’s local time zone.',
      fields: [
        OpsField('table', 'Table', options: choices(tables, 'name')),
        const OpsField('guest', 'Guest name'),
        const OpsField('party', 'Guest count', integer: true, initial: '2'),
        OpsField(
          'start',
          'Start (YYYY-MM-DD HH:MM)',
          initial: next.toString().substring(0, 16),
        ),
        OpsField(
          'end',
          'End (YYYY-MM-DD HH:MM)',
          initial: next
              .add(const Duration(hours: 1))
              .toString()
              .substring(0, 16),
        ),
      ],
      body: (values) {
        final start = DateTime.tryParse(values['start']!);
        final end = DateTime.tryParse(values['end']!);
        if (start == null || end == null) {
          throw const CafeApiException('Enter both dates as YYYY-MM-DD HH:MM.');
        }
        return {
          'tableSlug': values['table'],
          'guestName': values['guest'],
          'partySize': int.parse(values['party']!),
          'startsAt': start.toUtc().toIso8601String(),
          'endsAt': end.toUtc().toIso8601String(),
        };
      },
    );
  }

  Widget section(BuildContext context, String label) =>
      Text(label, style: Theme.of(context).textTheme.titleLarge);
}

class _RoundPage extends StatefulWidget {
  const _RoundPage({
    required this.api,
    required this.session,
    required this.outlet,
    required this.table,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;
  final PosJson table;

  @override
  State<_RoundPage> createState() => _RoundPageState();
}

class _RoundPageState extends State<_RoundPage> {
  final _items = <CounterLine>[];

  @override
  Widget build(BuildContext context) => OpsScreen(
    api: widget.api,
    session: widget.session,
    outlet: widget.outlet,
    title: '${widget.table['name']} round',
    load: () => widget.api.operationList(widget.outlet, '/counter/menu'),
    buildRecords: (actions, rows) {
      final total = _items.fold<int>(0, (sum, line) => sum + line.total);
      return [
        OpsCard(
          title: 'Current round',
          body: [
            if (_items.isEmpty) const Text('Select items from the menu.'),
            for (final (index, line) in _items.indexed)
              ListTile(
                title: Text('${line.quantity} × ${line.product.name}'),
                subtitle: Text(npr(line.total)),
                trailing: IconButton(
                  tooltip: 'Remove item',
                  icon: const Icon(Icons.close),
                  onPressed: () => setState(() => _items.removeAt(index)),
                ),
              ),
            Text('Total ${npr(total)}'),
          ],
          actions: [
            FilledButton(
              onPressed: _items.isEmpty
                  ? null
                  : () => actions.command(
                      title: 'Send to preparation',
                      path: "/floor/tables/${rowSlug(widget.table)}/orders",
                      body: (_) => {
                        'expectedTableVersion': widget.table['version'],
                        'expectedTotalPaisa': total,
                        'items': _items.map((line) => line.json).toList(),
                      },
                      onSuccess: (_) async {
                        if (context.mounted) Navigator.pop(context);
                      },
                    ),
              child: const Text('Send round'),
            ),
          ],
        ),
        for (final row in rows)
          OutlinedButton(
            onPressed: _items.length >= 40
                ? null
                : () async {
                    final line = await showDialog<CounterLine>(
                      context: context,
                      builder: (_) => CounterItemForm(
                        product: CounterProduct.fromJson(row),
                      ),
                    );
                    if (line != null && mounted) {
                      setState(() => _items.add(line));
                    }
                  },
            child: Text(
              '${row['name']} • ${npr(rowInt(row, 'basePricePaisa'))}',
            ),
          ),
      ];
    },
  );
}
