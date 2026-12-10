import 'dart:typed_data';

import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/core/printing/esc_pos_encoder.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';

enum KitchenTicketKind {
  newOrder('NEW ORDER'),
  modified('MODIFIED ORDER'),
  cancelled('CANCELLED'),
  reprint('REPRINT');

  const KitchenTicketKind(this.banner);
  final String banner;
}

class KitchenTicketTemplate {
  const KitchenTicketTemplate._();

  static Uint8List encode(
    PosJson ticket, {
    required PaperWidthMm paperWidth,
    KitchenTicketKind kind = KitchenTicketKind.newOrder,
  }) {
    final encoder = EscPosEncoder(paperWidth: paperWidth)..initialize();
    encoder
      ..setAlign(EscPosAlign.center)
      ..setBold(true)
      ..setDoubleSize(true)
      ..text(kind.banner)
      ..setDoubleSize(false);

    final station = ticket['stationName'] as String? ?? '';
    if (station.isNotEmpty) encoder.text(station);
    encoder.setBold(false);

    final number =
        (ticket['number'] ?? ticket['orderNumber'] ?? rowSlug(ticket))
            as String;
    if (number.isNotEmpty) encoder.text('Ticket: $number');

    final target = (ticket['tableName'] as String? ?? '').isNotEmpty
        ? 'Table: ${rowText(ticket, 'tableName')}'
        : ticket['channel'] as String? ?? '';
    if (target.isNotEmpty) encoder.text(target);

    final orderedAt =
        (ticket['orderedAt'] ?? ticket['createdAt']) as String? ?? '';
    if (orderedAt.isNotEmpty) encoder.text('Time: $orderedAt');

    encoder
      ..divider()
      ..setAlign(EscPosAlign.left);

    for (final item in objectList(ticket['items'])) {
      final qty = rowInt(item, 'quantity');
      final name = rowText(item, 'name');
      encoder
        ..setBold(true)
        ..wrappedText('${qty}x $name')
        ..setBold(false);
      final variant = item['variant'] as String?;
      if (variant != null && variant.isNotEmpty) {
        encoder.wrappedText('  $variant');
      }
      final modifiers = item['modifierNames'] ?? item['modifiers'];
      if (modifiers is List) {
        for (final mod in modifiers.whereType<String>()) {
          if (mod.trim().isNotEmpty) encoder.wrappedText('  + $mod');
        }
      }
      final notes = item['notes'] as String? ?? '';
      if (notes.isNotEmpty) encoder.wrappedText('  Note: $notes');
    }

    final reason = ticket['reason'] as String? ?? '';
    if (reason.isNotEmpty) {
      encoder
        ..divider()
        ..wrappedText('Reason: $reason');
    }

    encoder
      ..divider()
      ..feed(3)
      ..cut();
    return encoder.toBytes();
  }
}
