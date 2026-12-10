import 'dart:typed_data';

import 'package:cafepos_mobile/core/printing/print_queue.dart';
import 'package:cafepos_mobile/core/printing/printer_config.dart';
import 'package:cafepos_mobile/core/printing/printer_connection.dart';
import 'package:cafepos_mobile/core/printing/printer_service.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';
import 'package:cafepos_mobile/features/billing/presentation/printing/receipt_print_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

class _InMemoryPrinterConnection implements PrinterConnection {
  bool _connected = false;
  final List<Uint8List> sentPayloads = [];

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect({Duration timeout = const Duration(seconds: 5)}) async {
    _connected = true;
  }

  @override
  Future<void> write(
    Uint8List bytes, {
    Duration timeout = const Duration(seconds: 8),
  }) async {
    sentPayloads.add(bytes);
  }

  @override
  Future<void> close() async {
    _connected = false;
  }
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('prints confirmed receipt through mocked transport', (
    tester,
  ) async {
    final connection = _InMemoryPrinterConnection();
    final printerService = PrinterService(
      queue: PrintQueue(connectionFactory: (_) => connection),
    );
    final receiptService = ReceiptPrintService(printerService);
    const printer = PrinterConfig(
      id: 'counter-1',
      businessSlug: 'biz-1',
      outletSlug: 'out-1',
      name: 'Counter 80mm',
      connectionType: PrinterConnectionType.network,
      host: '192.168.1.100',
      paperWidth: PaperWidthMm.mm80,
      purpose: PrinterPurpose.customerReceipt,
    );

    final job = await receiptService.printReceipt(
      printer: printer,
      businessSlug: 'biz-1',
      outletSlug: 'out-1',
      receipt: {
        'slug': 'rcpt-1',
        'outletName': 'Patan',
        'number': 'R-001',
        'businessDate': '2026-12-04',
        'orderNumber': 'ORD-001',
        'subtotalPaisa': 12000,
        'discountPaisa': 0,
        'chargePaisa': 0,
        'totalPaisa': 12000,
        'paidPaisa': 12000,
        'refundedPaisa': 0,
        'items': [
          {'name': 'Espresso', 'quantity': 1, 'unitPaisa': 12000},
        ],
        'tenders': [
          {'method': 'cash', 'amountPaisa': 12000},
        ],
      },
    );
    expect(job.status, PrintJobStatus.sentToPrinter);
    expect(connection.sentPayloads, hasLength(1));
  });
}
