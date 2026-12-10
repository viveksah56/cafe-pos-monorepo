import 'package:cafepos_mobile/core/printing/printer_config.dart';
import 'package:cafepos_mobile/core/printing/printer_errors.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('rejects unapproved public hosts and cross-tenant printer configs', () {
    const publicHost = PrinterConfig(
      id: 'p1',
      businessSlug: 'biz-1',
      outletSlug: 'out-1',
      name: 'Bad Printer',
      connectionType: PrinterConnectionType.network,
      host: '8.8.8.8',
      paperWidth: PaperWidthMm.mm80,
      purpose: PrinterPurpose.customerReceipt,
    );
    expect(
      () => publicHost.validate(
        expectedBusinessSlug: 'biz-1',
        expectedOutletSlug: 'out-1',
      ),
      throwsA(
        isA<PrinterException>().having(
          (e) => e.code,
          'code',
          'PRINTER_CONFIG_INVALID',
        ),
      ),
    );

    const valid = PrinterConfig(
      id: 'p2',
      businessSlug: 'biz-1',
      outletSlug: 'out-1',
      name: 'Counter',
      connectionType: PrinterConnectionType.network,
      host: '192.168.1.100',
      paperWidth: PaperWidthMm.mm80,
      purpose: PrinterPurpose.customerReceipt,
    );
    expect(
      () => valid.validate(
        expectedBusinessSlug: 'biz-2',
        expectedOutletSlug: 'out-1',
      ),
      throwsA(
        isA<PrinterException>().having(
          (e) => e.code,
          'code',
          'PRINTER_TENANT_MISMATCH',
        ),
      ),
    );
  });
}
