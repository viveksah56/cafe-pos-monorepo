import 'dart:convert';
import 'dart:typed_data';

import 'printer_types.dart';

enum EscPosAlign { left, center, right }

class EscPosEncoder {
  EscPosEncoder({required this.paperWidth});

  final PaperWidthMm paperWidth;
  final BytesBuilder _buffer = BytesBuilder(copy: false);

  int get columns => paperWidth.columns;

  void initialize() {
    _buffer.add(const [0x1B, 0x40]); // ESC @
  }

  void setAlign(EscPosAlign align) {
    final mode = switch (align) {
      EscPosAlign.left => 0,
      EscPosAlign.center => 1,
      EscPosAlign.right => 2,
    };
    _buffer.add([0x1B, 0x61, mode]); // ESC a n
  }

  void setBold(bool enabled) {
    _buffer.add([0x1B, 0x45, enabled ? 1 : 0]); // ESC E n
  }

  void setDoubleSize(bool enabled) {
    _buffer.add([0x1D, 0x21, enabled ? 0x11 : 0x00]); // GS ! n
  }

  void text(String value) {
    final normalized = _normalizeText(value);
    _buffer.add(utf8.encode('$normalized\n'));
  }

  void wrappedText(String value) {
    final normalized = _normalizeText(value);
    for (final line in _wrap(normalized, columns)) {
      _buffer.add(utf8.encode('$line\n'));
    }
  }

  void row(String left, String right) {
    final cleanLeft = _normalizeText(left);
    final cleanRight = _normalizeText(right);
    if (cleanLeft.length + cleanRight.length + 1 <= columns) {
      final spaces = columns - cleanLeft.length - cleanRight.length;
      _buffer.add(utf8.encode('$cleanLeft${' ' * spaces}$cleanRight\n'));
      return;
    }
    final maxLeft = (columns - cleanRight.length - 1).clamp(8, columns);
    final lines = _wrap(cleanLeft, maxLeft);
    for (var i = 0; i < lines.length; i++) {
      if (i == 0) {
        final spaces = (columns - lines[i].length - cleanRight.length).clamp(
          1,
          columns,
        );
        _buffer.add(utf8.encode('${lines[i]}${' ' * spaces}$cleanRight\n'));
      } else {
        _buffer.add(utf8.encode('${lines[i]}\n'));
      }
    }
  }

  void divider([String char = '-']) {
    _buffer.add(utf8.encode('${char * columns}\n'));
  }

  void feed([int lines = 3]) {
    _buffer.add([0x1B, 0x64, lines.clamp(0, 255)]); // ESC d n
  }

  void cut({bool partial = true}) {
    _buffer.add([0x1D, 0x56, partial ? 1 : 0]); // GS V m
  }

  Uint8List toBytes() => _buffer.toBytes();

  static List<String> _wrap(String text, int width) {
    if (text.length <= width) return [text];
    final words = text.split(RegExp(r'\s+'));
    final lines = <String>[];
    var current = StringBuffer();
    for (final word in words) {
      if (word.length > width) {
        if (current.isNotEmpty) {
          lines.add(current.toString());
          current = StringBuffer();
        }
        for (var i = 0; i < word.length; i += width) {
          final end = (i + width < word.length) ? i + width : word.length;
          lines.add(word.substring(i, end));
        }
        continue;
      }
      if (current.isEmpty) {
        current.write(word);
      } else if (current.length + 1 + word.length <= width) {
        current.write(' $word');
      } else {
        lines.add(current.toString());
        current = StringBuffer(word);
      }
    }
    if (current.isNotEmpty) lines.add(current.toString());
    return lines;
  }

  static String _normalizeText(String input) =>
      input.replaceAll('\r', '').replaceAll('\t', '  ');
}
