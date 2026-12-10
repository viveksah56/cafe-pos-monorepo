import 'dart:async';

import 'package:flutter/services.dart';

import '../printer_config.dart';
import '../printer_connection.dart';
import '../printer_errors.dart';

class BluetoothPrinterConnection implements PrinterConnection {
  BluetoothPrinterConnection(this.config, {MethodChannel? channel})
    : _channel =
          channel ??
          const MethodChannel('com.cafepos.cafepos_mobile/bluetooth_printer');

  final PrinterConfig config;
  final MethodChannel _channel;
  bool _connected = false;

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect({Duration timeout = const Duration(seconds: 8)}) async {
    final address = config.deviceAddress;
    if (address == null || address.isEmpty) {
      throw const PrinterException(
        'PRINTER_CONFIG_INVALID',
        'Bluetooth printer address is missing.',
      );
    }
    try {
      await _channel
          .invokeMethod<void>('connect', {
            'address': address,
            'transport': config.connectionType.name,
          })
          .timeout(timeout);
      _connected = true;
    } on TimeoutException {
      throw PrinterException(
        'PRINTER_CONNECTION_TIMEOUT',
        'Timed out pairing/connecting to ${config.name}.',
      );
    } on MissingPluginException {
      throw const PrinterException(
        'PRINTER_NOT_CONNECTED',
        'Native Bluetooth printer bridge is unavailable on this device.',
      );
    } on PlatformException catch (error) {
      if (error.code == 'PERMISSION_DENIED') {
        throw PrinterException(
          'PRINTER_PERMISSION_DENIED',
          error.message ?? 'Bluetooth permission was denied.',
        );
      }
      throw PrinterException(
        'PRINTER_NOT_CONNECTED',
        error.message ?? 'Failed to connect to Bluetooth printer.',
      );
    }
  }

  @override
  Future<void> write(
    Uint8List bytes, {
    Duration timeout = const Duration(seconds: 10),
  }) async {
    if (!_connected) {
      throw const PrinterException(
        'PRINTER_NOT_CONNECTED',
        'Bluetooth printer is not connected.',
      );
    }
    try {
      await _channel
          .invokeMethod<void>('write', {
            'address': config.deviceAddress,
            'bytes': bytes,
          })
          .timeout(timeout);
    } on TimeoutException {
      throw PrinterException(
        'PRINT_DELIVERY_UNCERTAIN',
        'Timed out sending print data to ${config.name}.',
      );
    } on PlatformException catch (error) {
      throw PrinterException(
        'PRINT_DELIVERY_UNCERTAIN',
        error.message ?? 'Bluetooth write interrupted; verify paper output.',
      );
    }
  }

  @override
  Future<void> close() async {
    if (!_connected) return;
    _connected = false;
    try {
      await _channel.invokeMethod<void>('disconnect', {
        'address': config.deviceAddress,
      });
    } on MissingPluginException {
      // Ignore missing native bridge during teardown.
    } on PlatformException {
      // Ignore disconnect errors during cleanup.
    }
  }
}
