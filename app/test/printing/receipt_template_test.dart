import 'dart:convert';

import 'package:cafepos_mobile/core/printing/printer_types.dart';
import 'package:cafepos_mobile/features/billing/presentation/printing/receipt_template.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final sampleReceipt = {
    'slug': 'rcpt-001',
    'businessName': 'Himalayan Roast',
    'outletName': 'Patan Flagship',
    'pan': '600123456',
    'number': 'INV-2026-0042',
    'businessDate': '2026-12-04',
    'orderNumber': 'ORD-42',
    'subtotalPaisa': 30000,
    'discountPaisa': 2000,
    'taxPaisa': 3640,
    'totalPaisa': 31640,
    'paidPaisa': 31640,
    'items': [
      {'name': 'Cappuccino', 'quantity': 2, 'unitPaisa': 15000},
    ],
    'tenders': [
      {'method': 'esewa', 'amountPaisa': 31640},
    ],
  };

  test('renders persisted monetary totals and marks reprints', () {
    final bytes = ReceiptTemplate.encode(
      sampleReceipt,
      paperWidth: PaperWidthMm.mm80,
      isReprint: true,
      isFiscal: true,
    );
    final text = utf8.decode(bytes, allowMalformed: true);
    expect(text, contains('TAX INVOICE'));
    expect(text, contains('*** REPRINT COPY ***'));
    expect(text, contains('PAN: 600123456'));
    expect(text, contains('NPR 316.40'));
    expect(text, contains('eSewa'));
  });
}
