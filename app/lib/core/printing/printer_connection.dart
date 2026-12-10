import 'dart:typed_data';

import 'printer_config.dart';

abstract interface class PrinterConnection {
  bool get isConnected;
  Future<void> connect({Duration timeout});
  Future<void> write(Uint8List bytes, {Duration timeout});
  Future<void> close();
}

typedef PrinterConnectionFactory = PrinterConnection Function(
  PrinterConfig config,
);
