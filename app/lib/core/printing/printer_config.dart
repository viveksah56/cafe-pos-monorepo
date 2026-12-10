import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import 'printer_errors.dart';
import 'printer_types.dart';

class PrinterConfig {
  const PrinterConfig({
    required this.id,
    required this.businessSlug,
    required this.outletSlug,
    required this.name,
    required this.connectionType,
    required this.paperWidth,
    required this.purpose,
    this.host,
    this.port = 9100,
    this.deviceAddress,
    this.stationSlug,
    this.enabled = true,
  });

  final String id;
  final String businessSlug;
  final String outletSlug;
  final String name;
  final PrinterConnectionType connectionType;
  final PaperWidthMm paperWidth;
  final PrinterPurpose purpose;
  final String? host;
  final int port;
  final String? deviceAddress;
  final String? stationSlug;
  final bool enabled;

  void validate({
    required String expectedBusinessSlug,
    required String expectedOutletSlug,
  }) {
    if (businessSlug != expectedBusinessSlug ||
        outletSlug != expectedOutletSlug) {
      throw const PrinterException(
        'PRINTER_TENANT_MISMATCH',
        'Printer configuration does not belong to the active business or outlet.',
      );
    }
    if (name.trim().isEmpty) {
      throw const PrinterException(
        'PRINTER_CONFIG_INVALID',
        'Printer name is required.',
      );
    }
    if (connectionType == PrinterConnectionType.network) {
      final target = host?.trim() ?? '';
      if (target.isEmpty || !_isApprovedPrinterHost(target)) {
        throw const PrinterException(
          'PRINTER_CONFIG_INVALID',
          'Network printer host must be a valid local network IP or .local hostname.',
        );
      }
      if (port < 1 || port > 65535) {
        throw const PrinterException(
          'PRINTER_CONFIG_INVALID',
          'Network printer port must be between 1 and 65535.',
        );
      }
    } else if ((deviceAddress?.trim() ?? '').isEmpty) {
      throw const PrinterException(
        'PRINTER_CONFIG_INVALID',
        'Bluetooth printer device address is required.',
      );
    }
  }

  Map<String, Object?> toJson() => {
    'id': id,
    'businessSlug': businessSlug,
    'outletSlug': outletSlug,
    'name': name,
    'connectionType': connectionType.name,
    'paperWidthMm': paperWidth.millimeters,
    'purpose': purpose.name,
    'host': host,
    'port': port,
    'deviceAddress': deviceAddress,
    'stationSlug': stationSlug,
    'enabled': enabled,
  };

  factory PrinterConfig.fromJson(Map<String, Object?> json) {
    final connection = PrinterConnectionType.values
        .where((e) => e.name == json['connectionType'])
        .firstOrNull;
    final purpose = PrinterPurpose.values
        .where((e) => e.name == json['purpose'])
        .firstOrNull;
    final widthMm = json['paperWidthMm'];
    if (connection == null || purpose == null || widthMm is! int) {
      throw const PrinterException(
        'PRINTER_CONFIG_INVALID',
        'Invalid saved printer configuration.',
      );
    }
    return PrinterConfig(
      id: json['id'] as String? ?? '',
      businessSlug: json['businessSlug'] as String? ?? '',
      outletSlug: json['outletSlug'] as String? ?? '',
      name: json['name'] as String? ?? '',
      connectionType: connection,
      paperWidth: PaperWidthMm.fromMillimeters(widthMm),
      purpose: purpose,
      host: json['host'] as String?,
      port: json['port'] as int? ?? 9100,
      deviceAddress: json['deviceAddress'] as String?,
      stationSlug: json['stationSlug'] as String?,
      enabled: json['enabled'] as bool? ?? true,
    );
  }
}

bool _isApprovedPrinterHost(String host) {
  if (host.endsWith('.local') &&
      RegExp(r'^[a-zA-Z0-9-]+\.local$').hasMatch(host)) {
    return true;
  }
  return isPrivatePrinterAddress(host);
}

bool isPrivatePrinterAddress(String address) {
  final octets = address.split('.').map(int.tryParse).toList();
  if (octets.length != 4 || octets.any((v) => v == null || v < 0 || v > 255)) {
    return false;
  }
  final a = octets[0]!;
  final b = octets[1]!;
  return a == 10 || (a == 192 && b == 168) || (a == 172 && b >= 16 && b <= 31);
}

class OutletPrinterStore {
  OutletPrinterStore({SharedPreferencesAsync? preferences})
    : _preferences = preferences ?? SharedPreferencesAsync();

  final SharedPreferencesAsync _preferences;

  String _storageKey(String businessSlug, String outletSlug) =>
      'cafe-pos:printers:v1:$businessSlug:$outletSlug';

  Future<List<PrinterConfig>> load(
    String businessSlug,
    String outletSlug,
  ) async {
    final raw = await _preferences.getString(
      _storageKey(businessSlug, outletSlug),
    );
    if (raw == null || raw.isEmpty) return const [];
    final decoded = jsonDecode(raw);
    if (decoded is! List) return const [];
    return decoded
        .whereType<Map<Object?, Object?>>()
        .map((e) => PrinterConfig.fromJson(e.cast<String, Object?>()))
        .where(
          (p) => p.businessSlug == businessSlug && p.outletSlug == outletSlug,
        )
        .toList();
  }

  Future<void> save(
    String businessSlug,
    String outletSlug,
    List<PrinterConfig> printers,
  ) async {
    for (final printer in printers) {
      printer.validate(
        expectedBusinessSlug: businessSlug,
        expectedOutletSlug: outletSlug,
      );
    }
    await _preferences.setString(
      _storageKey(businessSlug, outletSlug),
      jsonEncode(printers.map((e) => e.toJson()).toList()),
    );
  }
}
