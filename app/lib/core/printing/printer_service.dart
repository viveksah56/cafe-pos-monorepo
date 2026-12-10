import 'dart:typed_data';

import 'adapters/bluetooth_printer.dart';
import 'adapters/network_printer.dart';
import 'esc_pos_encoder.dart';
import 'print_queue.dart';
import 'printer_config.dart';
import 'printer_connection.dart';
import 'printer_errors.dart';
import 'printer_types.dart';

class PrinterService {
  PrinterService({
    PrinterConnectionFactory? connectionFactory,
    PrintQueue? queue,
  }) : _queue =
           queue ??
           PrintQueue(
             connectionFactory:
                 connectionFactory ?? defaultPrinterConnectionFactory,
           );

  final PrintQueue _queue;

  static PrinterConnection defaultPrinterConnectionFactory(
    PrinterConfig config,
  ) => switch (config.connectionType) {
    PrinterConnectionType.network => NetworkPrinterConnection(config),
    PrinterConnectionType.bluetoothClassic ||
    PrinterConnectionType.ble => BluetoothPrinterConnection(config),
  };

  Future<PrintJob> printBytes({
    required PrinterConfig printer,
    required String businessSlug,
    required String outletSlug,
    required String jobKey,
    required Uint8List payload,
    bool isReprint = false,
  }) {
    printer.validate(
      expectedBusinessSlug: businessSlug,
      expectedOutletSlug: outletSlug,
    );
    if (!printer.enabled) {
      throw const PrinterException(
        'PRINTER_NOT_CONNECTED',
        'Selected printer is disabled.',
      );
    }
    return _queue.enqueue(
      PrintJob(
        jobKey: jobKey,
        printer: printer,
        payload: payload,
        isReprint: isReprint,
      ),
    );
  }

  Future<PrintJob> printTestPage({
    required PrinterConfig printer,
    required String businessSlug,
    required String outletSlug,
  }) {
    final encoder = EscPosEncoder(paperWidth: printer.paperWidth)
      ..initialize()
      ..setAlign(EscPosAlign.center)
      ..setBold(true)
      ..text('CAFE POS TEST PRINT')
      ..setBold(false)
      ..text(printer.name)
      ..text('${printer.paperWidth.millimeters}mm · ${printer.purpose.name}')
      ..divider()
      ..setAlign(EscPosAlign.left)
      ..row('Outlet', outletSlug)
      ..row('Transport', printer.connectionType.name)
      ..feed(3)
      ..cut();
    return printBytes(
      printer: printer,
      businessSlug: businessSlug,
      outletSlug: outletSlug,
      jobKey: 'test:${printer.id}:${DateTime.now().millisecondsSinceEpoch}',
      payload: encoder.toBytes(),
      isReprint: true,
    );
  }
}
