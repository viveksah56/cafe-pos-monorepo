import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';

class ThermalReceipt extends StatelessWidget {
  const ThermalReceipt({super.key, required this.receipt});
  final PosJson receipt;

  @override
  Widget build(BuildContext context) {
    final payments = objectList(receipt['tenders']);
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 350),
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: const Color(0xfffffcf2),
            borderRadius: BorderRadius.circular(6),
            border: Border.all(color: const Color(0xffcdbfae)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: DefaultTextStyle(
              style: const TextStyle(
                fontFamily: 'monospace',
                color: Color(0xff241b13),
                fontSize: 13,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 6,
                children: [
                  const Icon(
                    Icons.receipt_long_outlined,
                    color: Color(0xff241b13),
                  ),
                  Text(
                    rowText(receipt, 'outletName'),
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 17,
                    ),
                  ),
                  Text(
                    'Receipt ${receipt['number']}',
                    textAlign: TextAlign.center,
                  ),
                  Text(
                    rowText(receipt, 'businessDate'),
                    textAlign: TextAlign.center,
                  ),
                  const Divider(color: Color(0xffcdbfae)),
                  for (final row in objectList(receipt['items']))
                    _row(
                      '${row['quantity']} × ${row['name']}',
                      npr(rowInt(row, 'unitPaisa') * rowInt(row, 'quantity')),
                    ),
                  const Divider(color: Color(0xffcdbfae)),
                  _row('Subtotal', npr(rowInt(receipt, 'subtotalPaisa'))),
                  if (rowInt(receipt, 'discountPaisa') > 0)
                    _row('Discount', npr(-rowInt(receipt, 'discountPaisa'))),
                  if (rowInt(receipt, 'chargePaisa') > 0)
                    _row('Service charge', npr(rowInt(receipt, 'chargePaisa'))),
                  _row('Total', npr(rowInt(receipt, 'totalPaisa'))),
                  ...payments.map(
                    (row) => _row(
                      paymentMethodLabels[row['method']] ?? 'Payment',
                      npr(rowInt(row, 'amountPaisa')),
                    ),
                  ),
                  if (rowInt(receipt, 'refundedPaisa') > 0)
                    _row('Refunded', npr(rowInt(receipt, 'refundedPaisa'))),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _row(String label, String amount) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Expanded(child: Text(label)),
      const SizedBox(width: 8),
      Text(amount, textAlign: TextAlign.right),
    ],
  );
}
