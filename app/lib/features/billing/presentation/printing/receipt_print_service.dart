import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/core/printing/print_queue.dart';
import 'package:cafepos_mobile/core/printing/printer_config.dart';
import 'package:cafepos_mobile/core/printing/printer_errors.dart';
import 'package:cafepos_mobile/core/printing/printer_service.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';

import 'receipt_template.dart';

class ReceiptPrintService {
  const ReceiptPrintService(this._printerService);

  final PrinterService _printerService;

  Future<PrintJob> printReceipt({
    required PrinterConfig printer,
    required String businessSlug,
    required String outletSlug,
    required PosJson receipt,
    bool isReprint = false,
    bool isPreview = false,
    bool isFiscal = false,
    bool isCreditNote = false,
  }) {
    final allowedPurposes = {
      PrinterPurpose.customerReceipt,
      if (isFiscal) PrinterPurpose.fiscalReceipt,
      if (isCreditNote) PrinterPurpose.creditNote,
    };
    if (!allowedPurposes.contains(printer.purpose)) {
      throw const PrinterException(
        'PRINTER_CONFIG_INVALID',
        'Selected printer is not configured for receipt printing.',
      );
    }

    final total = rowInt(receipt, 'totalPaisa');
    final tenders = objectList(receipt['tenders']);
    final paid = receipt['paidPaisa'] is int
        ? rowInt(receipt, 'paidPaisa')
        : tenders.fold<int>(0, (sum, t) => sum + rowInt(t, 'amountPaisa'));
    if (!isPreview && !isCreditNote && tenders.isNotEmpty && paid < total) {
      throw const PrinterException(
        'PRINT_JOB_FAILED',
        'Confirmed receipt cannot be printed before payment is verified.',
      );
    }

    final payload = ReceiptTemplate.encode(
      receipt,
      paperWidth: printer.paperWidth,
      isReprint: isReprint,
      isPreview: isPreview,
      isFiscal: isFiscal,
      isCreditNote: isCreditNote,
    );

    final id = rowSlug(receipt).isNotEmpty
        ? rowSlug(receipt)
        : rowText(receipt, 'number');
    final jobKey = isReprint
        ? 'receipt:$id:reprint:${DateTime.now().millisecondsSinceEpoch}'
        : 'receipt:$id:${isPreview ? 'preview' : 'confirmed'}';

    return _printerService.printBytes(
      printer: printer,
      businessSlug: businessSlug,
      outletSlug: outletSlug,
      jobKey: jobKey,
      payload: payload,
      isReprint: isReprint,
    );
  }
}
