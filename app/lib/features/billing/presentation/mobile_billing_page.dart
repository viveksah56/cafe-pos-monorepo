import 'mobile_receipt_page.dart';

import 'dart:math';

import 'package:material_ui/material_ui.dart';
import 'package:cafepos_mobile/features/payments/data/payment_recovery_model.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';
import 'package:cafepos_mobile/features/payments/presentation/widgets/mobile_payment_qr.dart';
import 'package:cafepos_mobile/features/payments/presentation/widgets/mobile_khalti_checkout.dart';
import 'package:cafepos_mobile/features/payments/data/payment_checkout_service.dart';

const tenderNames = paymentMethodLabels;
const gatewayMethods = {'esewa', 'khalti'};

class MobileBillingPage extends StatefulWidget {
  const MobileBillingPage({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
    this.orderSlug,
    this.billSlug,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;
  final String? orderSlug;
  final String? billSlug;

  @override
  State<MobileBillingPage> createState() => _MobileBillingPageState();
}

class _MobileBillingPageState extends State<MobileBillingPage> {
  CafeApi get api => widget.api;
  StaffSession get session => widget.session;
  String get outlet => widget.outlet;
  String? get orderSlug => widget.orderSlug;
  String? get billSlug => widget.billSlug;
  final _pages = <String>[];

  Future<List<PosJson>> load() async {
    final suffix = orderSlug == null
        ? ''
        : '&orderSlug=${Uri.encodeQueryComponent(orderSlug!)}';
    final detail = billSlug;
    final cursor = _pages.isEmpty
        ? ''
        : '&cursor=${Uri.encodeQueryComponent(_pages.last)}';
    final result = await Future.wait<Object>([
      if (detail == null)
        api
            .operationEnvelope(
              outlet,
              '/billing/bills?limit=30&compact=true$suffix$cursor',
            )
            .then(
              (response) => <String, dynamic>{
                'data': response.data,
                'nextCursor': response.meta.nextCursor,
              },
            )
      else
        api
            .operationRead(
              outlet,
              '/billing/bills/${Uri.encodeComponent(detail)}',
            )
            .then(
              (bill) => <String, dynamic>{
                'data': [bill],
              },
            ),
      if (orderSlug != null && detail == null)
        api.operationRead(
          outlet,
          '/billing/orders/${Uri.encodeComponent(orderSlug!)}',
        )
      else
        Future.value(<String, dynamic>{}),
      if (detail != null &&
          session.can('drawer.view') &&
          session.can('payment.capture_cash'))
        openDrawers(api, outlet)
      else
        Future.value(<PosJson>[]),
      if (detail != null && session.can('payment.create'))
        api.operationRead(outlet, '/billing/methods')
      else
        Future.value(<String, dynamic>{}),
    ]);
    final envelope = result[0] as PosJson;
    return [
      {
        'bills': envelope['data'],
        'nextCursor': envelope['nextCursor'],
        'order': result[1],
        'drawers': result[2],
        'methods': result[3],
      },
    ];
  }

  @override
  Widget build(BuildContext context) => OpsScreen(
    key: ValueKey(_pages.lastOrNull),
    api: api,
    session: session,
    outlet: outlet,
    title: billSlug == null ? 'Billing' : 'Bill details',
    load: load,
    buildRecords: (actions, rows) {
      final orders = rows.single;
      final order = orders['order'] as PosJson;
      final bills = objectList(orders['bills']);
      final drawers = objectList(orders['drawers']);
      final methods =
          (orders['methods'] as PosJson?) ?? const <String, dynamic>{};
      final items = order.isEmpty ? <PosJson>[] : objectList(order['items']);
      return [
        if (order.isNotEmpty &&
            bills.isEmpty &&
            order['legacyReceiptSlug'] == null &&
            ['accepted', 'handed_over'].contains(order['status']))
          OpsCard(
            title: 'Order ${order['number']}',
            subtitle: npr(rowInt(order, 'subtotalPaisa')),
            body: [
              for (final line in items)
                Text('${line['quantity']} × ${line['name']}'),
            ],
            actions: [
              if (actions.can('bill.create'))
                FilledButton(
                  onPressed: () => createBills(actions, order, items, 1),
                  child: const Text('One bill'),
                ),
              if (actions.can('bill.create') &&
                  items.fold<int>(
                        0,
                        (sum, row) => sum + rowInt(row, 'quantity'),
                      ) >
                      1)
                PopupMenuButton<int>(
                  onSelected: (count) =>
                      createBills(actions, order, items, count),
                  itemBuilder: (_) => [
                    for (
                      var count = 2;
                      count <=
                          min(
                            12,
                            items.fold<int>(
                              0,
                              (sum, row) => sum + rowInt(row, 'quantity'),
                            ),
                          );
                      count++
                    )
                      PopupMenuItem(value: count, child: Text('$count bills')),
                  ],
                  child: const Padding(
                    padding: EdgeInsets.all(12),
                    child: Text('Split by item'),
                  ),
                ),
            ],
          ),
        if (order['legacyReceiptSlug'] case final String receiptSlug)
          if (actions.can('invoice.view'))
            OutlinedButton(
              onPressed: () => actions.open(
                MobileReceiptPage(
                  api: api,
                  session: session,
                  outlet: outlet,
                  slug: receiptSlug,
                ),
                reload: true,
              ),
              child: const Text('View cash receipt'),
            ),
        if (order.isEmpty && bills.isEmpty)
          const OpsCard(title: 'No open bills'),
        for (final bill in bills)
          if (billSlug != null)
            billCard(actions, bill, drawers, methods)
          else
            OpsCard(
              title: 'Order ${bill['orderNumber']} · bill ${bill['position']}',
              subtitle: '${npr(rowInt(bill, 'remainingPaisa'))} due',
              body: [
                Text('Total ${npr(rowInt(bill, 'totalPaisa'))}'),
                if (rowInt(bill, 'pendingPaisa') > 0)
                  Text(
                    'Pending verification ${npr(rowInt(bill, 'pendingPaisa'))}',
                  ),
              ],
              actions: [
                FilledButton.tonal(
                  onPressed: () => actions.open(
                    MobileBillingPage(
                      api: api,
                      session: session,
                      outlet: outlet,
                      billSlug: rowSlug(bill),
                    ),
                    reload: true,
                  ),
                  child: const Text('Open bill'),
                ),
              ],
            ),
        if (_pages.isNotEmpty || orders['nextCursor'] != null)
          Wrap(
            spacing: 8,
            children: [
              if (_pages.isNotEmpty)
                OutlinedButton(
                  onPressed: () => setState(() => _pages.removeLast()),
                  child: const Text('Previous bills'),
                ),
              if (orders['nextCursor'] case final String cursor)
                OutlinedButton(
                  onPressed: () => setState(() => _pages.add(cursor)),
                  child: const Text('Next bills'),
                ),
            ],
          ),
      ];
    },
  );

  void createBills(
    OpsActions actions,
    PosJson order,
    List<PosJson> items,
    int count,
  ) {
    final canAdjust = actions.can('approval.decide');
    actions.command(
      title: 'Create bills',
      path: "/billing/orders/${rowSlug(order)}/bills",
      description: count > 1
          ? 'Enter the quantity for each item on each bill.'
          : null,
      fields: [
        if (count > 1)
          for (final line in items)
            for (var index = 0; index < count; index++)
              OpsField(
                '${rowSlug(line)}:$index',
                '${line['name']} · bill ${index + 1} (of ${line['quantity']} units)',
                integer: true,
                initial: index == 0 ? '${line['quantity']}' : '0',
              ),
        if (canAdjust) ...const [
          OpsField('discount', 'Discount (NPR)', money: true, initial: '0.00'),
          OpsField(
            'charge',
            'Service charge (NPR)',
            money: true,
            initial: '0.00',
          ),
          OpsField('reason', 'Adjustment reason', required: false),
        ],
      ],
      body: (values) => {
        'expectedSubtotalPaisa': order['subtotalPaisa'],
        if (count > 1)
          'groups': [
            for (var index = 0; index < count; index++)
              [
                for (final line in items)
                  if (int.parse(values['${rowSlug(line)}:$index']!)
                      case final quantity when quantity > 0)
                    {'lineSlug': rowSlug(line), 'quantity': quantity},
              ],
          ],
        if (canAdjust) 'discountPaisa': parsePaisa(values['discount']!),
        if (canAdjust) 'chargePaisa': parsePaisa(values['charge']!),
        if (values['reason']?.isNotEmpty == true) 'reason': values['reason'],
      },
    );
  }

  Widget billCard(
    OpsActions actions,
    PosJson bill,
    List<PosJson> drawers,
    PosJson methods,
  ) {
    final tenders = objectList(bill['tenders']);
    final available = rowInt(bill, 'availablePaisa');
    final remaining = rowInt(bill, 'remainingPaisa');
    final path = "/billing/bills/${rowSlug(bill)}";
    final receipt = bill['receipt'] as PosJson?;
    return OpsCard(
      title: 'Order ${bill['orderNumber']} · bill ${bill['position']}',
      subtitle: receipt == null ? '${npr(remaining)} due' : 'Receipt issued',
      body: [
        for (final line in objectList(bill['items']))
          Text('${line['quantity']} × ${line['name']}'),
        Text('Subtotal ${npr(rowInt(bill, 'subtotalPaisa'))}'),
        if (rowInt(bill, 'discountPaisa') > 0)
          Text('Discount ${npr(rowInt(bill, 'discountPaisa'))}'),
        if (rowInt(bill, 'chargePaisa') > 0)
          Text('Service charge ${npr(rowInt(bill, 'chargePaisa'))}'),
        Text('Bill total ${npr(rowInt(bill, 'totalPaisa'))}'),
        for (final tender in tenders) ...[
          Text(
            '${tenderNames[tender['method']]} • ${npr(rowInt(tender, 'amountPaisa'))} • ${PaymentRecoveryStatus.parse(tender['paymentStatus'])?.label ?? rowStatus(tender)}',
          ),
          if (PaymentRecoveryStatus.parse(tender['paymentStatus']) ==
              PaymentRecoveryStatus.requiresReview)
            const Text(paymentReviewGuidance),
          if (tender['status'] == 'pending' &&
              (PaymentRecoveryStatus.parse(tender['paymentStatus'])
                      ?.canOpenCheckout ??
                  true) &&
              gatewayMethods.contains(tender['method']) &&
              actions.can('payment.create'))
            OutlinedButton(
              onPressed: () => showGatewayCheckout(
                actions,
                rowText(tender, 'method'),
                rowSlug(tender),
                rowInt(tender, 'amountPaisa'),
              ),
              child: Text(
                tender['method'] == 'esewa' ? 'Payment QR' : 'Open checkout',
              ),
            ),
          if (tender['status'] == 'pending' &&
              (tender['method'] != 'khalti' || tender['reference'] != null) &&
              actions.can('payment.create'))
            OutlinedButton(
              onPressed: () => verifyTender(
                actions,
                rowText(tender, 'method'),
                rowSlug(tender),
              ),
              child: const Text('Verify status'),
            ),
        ],
      ],
      actions: [
        if (receipt == null &&
            available > 0 &&
            actions.can('payment.create')) ...[
          if (drawers.isNotEmpty && actions.can('payment.capture_cash'))
            FilledButton.tonal(
              onPressed: () => take(actions, bill, drawers, 'cash'),
              child: const Text('Add cash'),
            ),
          for (final method in ['card_terminal', 'bank_transfer'])
            OutlinedButton(
              onPressed: () => take(actions, bill, drawers, method),
              child: Text(
                method == 'card_terminal' ? 'Record card' : 'Record transfer',
              ),
            ),
          for (final gateway in gatewayMethods)
            if (methods[gateway] != null)
              OutlinedButton(
                onPressed: () => take(actions, bill, drawers, gateway),
                child: Text('Pay ${tenderNames[gateway]}'),
              ),
        ],
        if (receipt == null && remaining == 0 && actions.can('invoice.issue'))
          FilledButton(
            onPressed: () => actions.command(
              title: 'Issue receipt',
              path: '$path/receipt',
              body: (_) => {'expectedVersion': bill['version']},
              onSuccess: (row) => actions.open(
                MobileReceiptPage(
                  api: api,
                  session: session,
                  outlet: outlet,
                  slug: rowSlug(row),
                ),
                reload: true,
              ),
            ),
            child: const Text('Issue receipt'),
          ),
        if (receipt != null && actions.can('invoice.view'))
          OutlinedButton(
            onPressed: () => actions.open(
              MobileReceiptPage(
                api: api,
                session: session,
                outlet: outlet,
                slug: rowSlug(receipt),
              ),
              reload: true,
            ),
            child: const Text('View receipt'),
          ),
      ],
    );
  }

  Future<void> showGatewayCheckout(
    OpsActions actions,
    String method,
    String tender,
    int amount,
  ) async {
    if (!actions.context.mounted) return;
    final verify = await showDialog<bool>(
      context: actions.context,
      builder: (_) => method == 'esewa'
          ? MobilePaymentQr(
              api: api,
              outlet: outlet,
              tender: tender,
              amountPaisa: amount,
            )
          : MobileKhaltiCheckout(
              service: PaymentCheckoutService(api),
              outlet: outlet,
              tender: tender,
              amountPaisa: amount,
            ),
    );
    if (!actions.context.mounted) return;
    actions.refresh();
    if (verify == true) await verifyTender(actions, method, tender);
  }

  Future<void> verifyTender(OpsActions actions, String method, String tender) {
    final label = tenderNames[method] ?? method;
    return actions.command(
      title: 'Verify $label status',
      path: '/billing/tenders/${Uri.encodeComponent(tender)}/verify',
      onSuccess: (result) {
        final status = PaymentRecoveryStatus.parse(result['paymentStatus']);
        return actions.info(
          '$label status',
          Text(
            status == PaymentRecoveryStatus.requiresReview
                ? paymentReviewGuidance
                : result['providerStatus'] == 'Expired'
                ? 'The provider confirmed that the checkout expired.'
                : status?.label ??
                      '${result['providerStatus'] ?? result['state']}',
          ),
        );
      },
    );
  }

  void take(
    OpsActions actions,
    PosJson bill,
    List<PosJson> drawers,
    String method,
  ) {
    final cash = method == 'cash';
    final gateway = gatewayMethods.contains(method);
    final label = tenderNames[method] ?? method;
    actions.command(
      title: method == 'esewa' ? 'Generate payment QR' : 'Record $label',
      path: "/billing/bills/${rowSlug(bill)}/tenders",
      description: cash
          ? 'Confirm the amount physically received.'
          : method == 'esewa'
          ? 'Reserve this amount and show the customer a payment QR.'
          : gateway
          ? 'Reserve this amount, then open the provider checkout.'
          : 'Enter the reference after the external payment is confirmed.',
      onSuccess: gateway
          ? (result) async {
              final slug = result['tenderSlug'] as String;
              final updated = result['bill'] as PosJson;
              final tender = objectList(updated['tenders'])
                  .firstWhere((entry) => rowSlug(entry) == slug);
              await showGatewayCheckout(
                actions,
                method,
                slug,
                rowInt(tender, 'amountPaisa'),
              );
            }
          : null,
      fields: [
        OpsField(
          'amount',
          'Amount to apply (NPR)',
          money: true,
          initial: cashField(rowInt(bill, 'availablePaisa')),
        ),
        if (cash) ...[
          OpsField('drawer', 'Drawer', options: choices(drawers, 'name')),
          const OpsField(
            'received',
            'Cash received (NPR)',
            money: true,
            required: false,
          ),
        ] else if (!gateway)
          const OpsField('reference', 'Transaction reference'),
      ],
      body: (values) => {
        'method': method,
        'expectedVersion': bill['version'],
        'amountPaisa': parsePaisa(values['amount']!),
        if (cash) ...{
          'drawerSlug': values['drawer'],
          'receivedPaisa':
              parsePaisa(values['received']!) ?? parsePaisa(values['amount']!),
        } else if (!gateway)
          'reference': values['reference'],
      },
    );
  }
}
