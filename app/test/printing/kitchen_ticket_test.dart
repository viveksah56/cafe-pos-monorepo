import 'dart:convert';

import 'package:cafepos_mobile/core/printing/printer_types.dart';
import 'package:cafepos_mobile/features/kitchen/presentation/printing/kitchen_ticket_template.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('prints a ticket using the preparation API response', () {
    final bytes = KitchenTicketTemplate.encode({
      'slug': 'ticket-1',
      'stationSlug': 'bar-1',
      'orderNumber': 'ORD-101',
      'createdAt': '2026-12-04T04:57:00.000Z',
      'items': [
        {
          'name': 'Latte',
          'quantity': 1,
          'variant': 'Large',
          'modifierNames': ['Oat milk'],
          'notes': null,
        },
      ],
    }, paperWidth: PaperWidthMm.mm80);
    final text = utf8.decode(bytes, allowMalformed: true);
    expect(text, contains('ORD-101'));
    expect(text, contains('Large'));
    expect(text, contains('+ Oat milk'));
  });

  test(
    'renders kitchen ticket with modifiers, notes, and cancellation banner',
    () {
      final bytes = KitchenTicketTemplate.encode(
        {
          'slug': 'kds-10',
          'number': 'K-104',
          'stationName': 'Espresso Bar',
          'tableName': 'T-04',
          'orderedAt': '10:42',
          'reason': 'Guest changed order',
          'items': [
            {
              'name': 'Iced Latte',
              'quantity': 2,
              'modifiers': ['Oat Milk', 'Extra Shot'],
              'notes': 'Less ice',
            },
          ],
        },
        paperWidth: PaperWidthMm.mm58,
        kind: KitchenTicketKind.cancelled,
      );
      final text = utf8.decode(bytes, allowMalformed: true);
      expect(text, contains('CANCELLED'));
      expect(text, contains('Espresso Bar'));
      expect(text, contains('2x Iced Latte'));
      expect(text, contains('+ Oat Milk'));
      expect(text, contains('Note: Less ice'));
      expect(text, contains('Reason: Guest changed order'));
    },
  );
}
