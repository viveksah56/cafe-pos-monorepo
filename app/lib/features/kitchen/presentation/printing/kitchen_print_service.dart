import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/core/printing/print_queue.dart';
import 'package:cafepos_mobile/core/printing/printer_config.dart';
import 'package:cafepos_mobile/core/printing/printer_errors.dart';
import 'package:cafepos_mobile/core/printing/printer_service.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';

import 'kitchen_ticket_template.dart';

class KitchenPrintService {
  const KitchenPrintService(this._printerService);

  final PrinterService _printerService;

  PrinterConfig? resolvePrinterForStation(
    List<PrinterConfig> printers, {
    required String stationSlug,
  }) {
    final enabled = printers.where(
      (p) =>
          p.enabled &&
          (p.purpose == PrinterPurpose.kitchenTicket ||
              p.purpose == PrinterPurpose.barTicket),
    );
    final exact = enabled
        .where((p) => p.stationSlug == stationSlug)
        .firstOrNull;
    return exact ?? enabled.where((p) => p.stationSlug == null).firstOrNull;
  }

  Future<PrintJob> printTicket({
    required PrinterConfig printer,
    required String businessSlug,
    required String outletSlug,
    required PosJson ticket,
    KitchenTicketKind kind = KitchenTicketKind.newOrder,
  }) {
    if (printer.purpose != PrinterPurpose.kitchenTicket &&
        printer.purpose != PrinterPurpose.barTicket) {
      throw const PrinterException(
        'PRINTER_CONFIG_INVALID',
        'Selected printer is not configured for kitchen or bar tickets.',
      );
    }
    final isReprint = kind == KitchenTicketKind.reprint;
    final ticketId = rowSlug(ticket).isNotEmpty
        ? rowSlug(ticket)
        : rowText(ticket, 'number');
    final version = ticket['version'] ?? 1;
    final jobKey = isReprint
        ? 'kds:$ticketId:reprint:${DateTime.now().millisecondsSinceEpoch}'
        : 'kds:$ticketId:v$version:${kind.name}';

    return _printerService.printBytes(
      printer: printer,
      businessSlug: businessSlug,
      outletSlug: outletSlug,
      jobKey: jobKey,
      payload: KitchenTicketTemplate.encode(
        ticket,
        paperWidth: printer.paperWidth,
        kind: kind,
      ),
      isReprint: isReprint,
    );
  }
}
