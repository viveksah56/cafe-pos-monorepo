import 'dart:typed_data';

import 'package:cafepos_mobile/core/printing/print_queue.dart';
import 'package:cafepos_mobile/core/printing/printer_config.dart';
import 'package:cafepos_mobile/core/printing/printer_connection.dart';
import 'package:cafepos_mobile/core/printing/printer_errors.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';
import 'package:flutter_test/flutter_test.dart';

class _FakeConnection implements PrinterConnection {
  _FakeConnection({this.failWrite = false});

  final bool failWrite;
  bool connected = false;
  int writes = 0;

  @override
  bool get isConnected => connected;

  @override
  Future<void> connect({Duration timeout = const Duration(seconds: 5)}) async {
    connected = true;
  }

  @override
  Future<void> write(
    Uint8List bytes, {
    Duration timeout = const Duration(seconds: 8),
  }) async {
    if (failWrite) {
      throw const PrinterException(
        'PRINT_DELIVERY_UNCERTAIN',
        'Write timed out',
      );
    }
    writes++;
  }

  @override
  Future<void> close() async {
    connected = false;
  }
}

void main() {
  const printer = PrinterConfig(
    id: 'p1',
    businessSlug: 'biz-1',
    outletSlug: 'out-1',
    name: 'Counter 80mm',
    connectionType: PrinterConnectionType.network,
    host: '192.168.1.50',
    paperWidth: PaperWidthMm.mm80,
    purpose: PrinterPurpose.customerReceipt,
  );

  test('blocks duplicate jobs unless marked as reprint', () async {
    final queue = PrintQueue(connectionFactory: (_) => _FakeConnection());
    final payload = Uint8List.fromList([1, 2, 3]);
    final job = await queue.enqueue(
      PrintJob(jobKey: 'rcpt-1', printer: printer, payload: payload),
    );
    expect(job.status, PrintJobStatus.sentToPrinter);

    expect(
      () => queue.enqueue(
        PrintJob(jobKey: 'rcpt-1', printer: printer, payload: payload),
      ),
      throwsA(isA<PrinterException>()),
    );

    final reprint = await queue.enqueue(
      PrintJob(
        jobKey: 'rcpt-1',
        printer: printer,
        payload: payload,
        isReprint: true,
      ),
    );
    expect(reprint.status, PrintJobStatus.sentToPrinter);
  });

  test('marks uncertain write failures as requiresReview', () async {
    final queue = PrintQueue(
      connectionFactory: (_) => _FakeConnection(failWrite: true),
    );
    final job = PrintJob(
      jobKey: 'rcpt-2',
      printer: printer,
      payload: Uint8List.fromList([1, 2, 3]),
    );
    await expectLater(
      queue.enqueue(job),
      throwsA(
        isA<PrinterException>().having(
          (e) => e.code,
          'code',
          'PRINT_DELIVERY_UNCERTAIN',
        ),
      ),
    );
    expect(job.status, PrintJobStatus.requiresReview);
  });
}
