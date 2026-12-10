import 'dart:async';
import 'dart:io';
import 'dart:typed_data';

import '../printer_config.dart';
import '../printer_connection.dart';
import '../printer_errors.dart';

class NetworkPrinterConnection implements PrinterConnection {
  NetworkPrinterConnection(this.config);

  final PrinterConfig config;
  Socket? _socket;

  @override
  bool get isConnected => _socket != null;

  @override
  Future<void> connect({Duration timeout = const Duration(seconds: 5)}) async {
    final host = config.host;
    if (host == null || host.isEmpty) {
      throw const PrinterException(
        'PRINTER_CONFIG_INVALID',
        'Network printer host is missing.',
      );
    }
    try {
      final addresses = await InternetAddress.lookup(
        host,
        type: InternetAddressType.IPv4,
      ).timeout(timeout);
      final address = addresses
          .where((address) => isPrivatePrinterAddress(address.address))
          .firstOrNull;
      if (address == null) {
        throw const PrinterException(
          'PRINTER_CONFIG_INVALID',
          'The printer address must resolve to a private IPv4 address.',
        );
      }
      _socket = await Socket.connect(address, config.port, timeout: timeout);
    } on TimeoutException {
      throw PrinterException(
        'PRINTER_CONNECTION_TIMEOUT',
        'Timed out connecting to ${config.name} at $host:${config.port}.',
      );
    } on SocketException catch (error) {
      throw PrinterException(
        'PRINTER_NOT_CONNECTED',
        'Unable to reach ${config.name}: ${error.message}.',
      );
    }
  }

  @override
  Future<void> write(
    Uint8List bytes, {
    Duration timeout = const Duration(seconds: 8),
  }) async {
    final socket = _socket;
    if (socket == null) {
      throw const PrinterException(
        'PRINTER_NOT_CONNECTED',
        'Printer connection is not open.',
      );
    }
    try {
      socket.add(bytes);
      await socket.flush().timeout(timeout);
    } on TimeoutException {
      throw PrinterException(
        'PRINT_DELIVERY_UNCERTAIN',
        'Timed out waiting for ${config.name} to acknowledge print data.',
      );
    } on SocketException catch (error) {
      throw PrinterException(
        'PRINT_DELIVERY_UNCERTAIN',
        'Connection interrupted while printing to ${config.name}: ${error.message}.',
      );
    }
  }

  @override
  Future<void> close() async {
    final socket = _socket;
    _socket = null;
    await socket?.close();
  }
}
