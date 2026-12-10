import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/billing/presentation/printing/receipt_print_service.dart';
import 'package:cafepos_mobile/features/devices/presentation/widgets/outlet_print_button.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';
import 'package:cafepos_mobile/features/billing/presentation/widgets/thermal_receipt.dart';

const tenderNames = paymentMethodLabels;
const gatewayMethods = {'esewa', 'khalti'};

class MobileReceiptPage extends StatelessWidget {
  const MobileReceiptPage({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
    required this.slug,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;
  final String slug;

  @override
  Widget build(BuildContext context) => OpsScreen(
    api: api,
    session: session,
    outlet: outlet,
    title: 'Receipt',
    load: () async {
      final receipt = await api.operationRead(
        outlet,
        '/counter/receipts/$slug',
      );
      final drawers = session.can('drawer.view') && session.can('refund.create')
          ? await openDrawers(api, outlet)
          : <PosJson>[];
      return [
        {...receipt, 'drawers': drawers},
      ];
    },
    buildRecords: (actions, rows) {
      final receipt = rows.single;
      final refunds = objectList(receipt['refunds']);
      final tenders = objectList(receipt['tenders']);
      final drawers = objectList(receipt['drawers']);
      final total = rowInt(receipt, 'totalPaisa');
      final refunded = rowInt(receipt, 'refundedPaisa');
      final canRefund =
          actions.can('refund.create') && actions.can('approval.decide');
      return [
        ThermalReceipt(receipt: receipt),
        OpsCard(
          title: 'Receipt details',
          body: [
            for (final row in refunds)
              SelectableText(
                'Refund ${npr(rowInt(row, 'amountPaisa'))} · ${rowSlug(row)}',
              ),
            SelectableText(slug),
          ],
          actions: [
            if (session.can('invoice.view') && session.businessSlug != null)
              OutletPrintButton(
                businessSlug: session.businessSlug!,
                outlet: outlet,
                label: 'Print receipt copy',
                purposes: const {PrinterPurpose.customerReceipt},
                send: (service, printer) =>
                    ReceiptPrintService(service).printReceipt(
                      printer: printer,
                      businessSlug: session.businessSlug!,
                      outletSlug: outlet,
                      receipt: receipt,
                      isReprint: true,
                    ),
              ),
            if (tenders.isEmpty &&
                canRefund &&
                total > refunded &&
                drawers.isNotEmpty)
              OutlinedButton(
                onPressed: () =>
                    refund(actions, null, drawers, total - refunded),
                child: const Text('Refund cash'),
              ),
          ],
        ),
        for (final tender in tenders) ...[
          OpsCard(
            title: tenderNames[tender['method']] ?? 'Payment',
            subtitle: npr(rowInt(tender, 'amountPaisa')),
            actions: [
              if (canRefund &&
                  (tender['method'] != 'cash' || drawers.isNotEmpty))
                OutlinedButton(
                  onPressed: () {
                    final prior = refunds
                        .where((row) => row['tenderSlug'] == tender['slug'])
                        .fold(
                          0,
                          (sum, row) => sum + rowInt(row, 'amountPaisa'),
                        );
                    final remaining = rowInt(tender, 'amountPaisa') - prior;
                    if (remaining > 0) {
                      refund(actions, tender, drawers, remaining);
                    } else {
                      actions.info(
                        'Refunded',
                        const Text(
                          'This payment has already been refunded in full.',
                        ),
                      );
                    }
                  },
                  child: const Text('Record refund'),
                ),
            ],
          ),
        ],
      ];
    },
  );

  void refund(
    OpsActions actions,
    PosJson? tender,
    List<PosJson> drawers,
    int remaining,
  ) {
    final cash = tender == null || tender['method'] == 'cash';
    actions.command(
      title: 'Record refund',
      path: '/billing/receipts/$slug/refunds',
      description: cash
          ? 'Refundable cash ${npr(remaining)}'
          : 'Record the already completed external refund.',
      fields: [
        OpsField(
          'amount',
          'Refund amount (NPR)',
          money: true,
          initial: cashField(remaining),
        ),
        const OpsField('reason', 'Reason'),
        if (cash)
          OpsField('drawer', 'Refund drawer', options: choices(drawers, 'name'))
        else
          const OpsField('reference', 'External refund reference'),
      ],
      body: (values) {
        final drawer = drawers
            .where((row) => rowSlug(row) == values['drawer'])
            .firstOrNull;
        return {
          'amountPaisa': parsePaisa(values['amount']!),
          'reason': values['reason'],
          if (tender != null) 'tenderSlug': rowSlug(tender),
          if (cash) ...{
            'drawerSlug': rowSlug(drawer!),
            'expectedDrawerVersion': drawer['version'],
          } else
            'reference': values['reference'],
        };
      },
    );
  }
}
