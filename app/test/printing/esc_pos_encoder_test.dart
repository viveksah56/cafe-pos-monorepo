import 'dart:convert';

import 'package:cafepos_mobile/core/printing/esc_pos_encoder.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('encodes 58mm and 80mm rows and wraps long product names', () {
    final encoder58 = EscPosEncoder(paperWidth: PaperWidthMm.mm58)
      ..initialize()
      ..row('Single Origin Ethiopian Pour Over Reserve', 'NPR 450.00')
      ..cut();
    final output58 = utf8.decode(encoder58.toBytes(), allowMalformed: true);
    expect(output58, contains('NPR 450.00'));
    expect(output58, contains('Single Origin'));

    final encoder80 = EscPosEncoder(paperWidth: PaperWidthMm.mm80)
      ..initialize()
      ..row('Americano', 'NPR 180.00')
      ..cut();
    final output80 = utf8.decode(encoder80.toBytes(), allowMalformed: true);
    expect(output80, contains('Americano'));
    expect(output80, contains('NPR 180.00'));
  });

  test('preserves Nepali UTF-8 text in receipt lines', () {
    final encoder = EscPosEncoder(paperWidth: PaperWidthMm.mm80)
      ..initialize()
      ..text('हिमालयन कफी हाउस')
      ..cut();
    final output = utf8.decode(encoder.toBytes());
    expect(output, contains('हिमालयन कफी हाउस'));
  });
}
