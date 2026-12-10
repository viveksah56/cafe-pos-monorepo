import 'dart:typed_data';

import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/core/printing/esc_pos_encoder.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';

class ReceiptTemplate {
  const ReceiptTemplate._();

  static Uint8List encode(
    PosJson receipt, {
    required PaperWidthMm paperWidth,
    bool isReprint = false,
    bool isPreview = false,
    bool isFiscal = false,
    bool isCreditNote = false,
  }) {
    final items = objectList(receipt['items']);
    final tenders = objectList(receipt['tenders']);
    final totalPaisa = rowInt(receipt, 'totalPaisa');
    final paidPaisa =
        receipt['paidPaisa'] as int? ??
        (tenders.isEmpty && receipt['tenderedPaisa'] is int
            ? rowInt(receipt, 'tenderedPaisa') - rowInt(receipt, 'changePaisa')
            : tenders.fold<int>(0, (sum, t) => sum + rowInt(t, 'amountPaisa')));
    final balancePaisa = (totalPaisa - paidPaisa).clamp(0, totalPaisa);

    final encoder = EscPosEncoder(paperWidth: paperWidth)..initialize();
    encoder
      ..setAlign(EscPosAlign.center)
      ..setBold(true);

    if (isCreditNote) {
      encoder.text('CREDIT NOTE');
    } else if (isFiscal) {
      encoder.text('TAX INVOICE');
    } else if (isPreview) {
      encoder.text('PROFORMA / PREVIEW');
    } else {
      encoder.text('RECEIPT');
    }
    if (isReprint) {
      encoder.text('*** REPRINT COPY ***');
    }

    final businessName = receipt['businessName'] as String? ?? '';
    if (businessName.isNotEmpty) encoder.text(businessName);
    encoder
      ..text(rowText(receipt, 'outletName'))
      ..setBold(false);

    final address = receipt['address'] as String? ?? '';
    if (address.isNotEmpty) encoder.wrappedText(address);
    final pan = receipt['pan'] as String? ?? '';
    if (pan.isNotEmpty) encoder.text('PAN: $pan');

    final number = rowText(receipt, 'number');
    if (number.isNotEmpty) encoder.text('No: $number');
    final date = rowText(receipt, 'businessDate');
    if (date.isNotEmpty) encoder.text('Date: $date');
    final orderRef = rowText(receipt, 'orderNumber');
    if (orderRef.isNotEmpty) encoder.text('Order: $orderRef');

    encoder
      ..divider()
      ..setAlign(EscPosAlign.left);

    for (final item in items) {
      final qty = rowInt(item, 'quantity');
      final unit = rowInt(item, 'unitPaisa');
      final lineTotal = unit * qty;
      encoder.row('$qty x ${rowText(item, 'name')}', npr(lineTotal));
    }

    encoder
      ..divider()
      ..row('Subtotal', npr(rowInt(receipt, 'subtotalPaisa')));

    final discount = rowInt(receipt, 'discountPaisa');
    if (discount > 0) {
      encoder.row('Discount', npr(-discount));
    }
    final charge = receipt['chargePaisa'] as int? ?? 0;
    if (charge > 0) {
      encoder.row('Service charge', npr(charge));
    }
    final tax = receipt['taxPaisa'] as int? ?? 0;
    if (tax > 0) {
      encoder.row('Tax / VAT', npr(tax));
    }

    encoder
      ..setBold(true)
      ..row('Total', npr(totalPaisa))
      ..setBold(false);

    for (final tender in tenders) {
      final method = paymentMethodLabels[tender['method']] ?? 'Payment';
      encoder.row(method, npr(rowInt(tender, 'amountPaisa')));
    }
    if (paidPaisa > 0) {
      encoder.row('Paid', npr(paidPaisa));
    }
    if (balancePaisa > 0) {
      encoder.row('Balance due', npr(balancePaisa));
    }
    final refunded = receipt['refundedPaisa'] as int? ?? 0;
    if (refunded > 0) {
      encoder.row('Refunded', npr(refunded));
    }

    encoder
      ..divider()
      ..setAlign(EscPosAlign.center)
      ..text('Thank you')
      ..feed(3)
      ..cut();

    return encoder.toBytes();
  }
}
