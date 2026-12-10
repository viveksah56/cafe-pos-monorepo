import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

abstract interface class SessionStorage {
  Future<String?> read(String origin);
  Future<void> write(String origin, String token);
  Future<void> clear();
}

/// Only the installation marker is stored in ordinary app preferences.
final class DeviceSessionStorage implements SessionStorage {
  DeviceSessionStorage({
    FlutterSecureStorage? vault,
    SharedPreferencesAsync? preferences,
  }) : _vault =
           vault ??
           const FlutterSecureStorage(
             iOptions: IOSOptions(
               accessibility: KeychainAccessibility.unlocked_this_device,
               synchronizable: false,
             ),
           ),
       _preferences = preferences ?? SharedPreferencesAsync();

  static const _key = 'cafe-pos-staff-session-v1';
  static const _installed = 'cafe-pos-installation-v1';
  final FlutterSecureStorage _vault;
  final SharedPreferencesAsync _preferences;
  Future<void>? _initialization;

  Future<void> _prepare() => _initialization ??= _initialize();

  Future<void> _initialize() async {
    if (await _preferences.getBool(_installed) == true) return;
    // iOS Keychain entries can outlive an uninstall. Discard them on a new installation.
    await _vault.delete(key: _key);
    await _preferences.setBool(_installed, true);
  }

  @override
  Future<String?> read(String origin) async {
    await _prepare();
    final raw = await _vault.read(key: _key);
    if (raw == null) return null;
    try {
      final value = jsonDecode(raw);
      if (value case {'origin': final String saved, 'token': final String token}
          when saved == origin &&
              RegExp(r'^[A-Za-z0-9_-]{43}$').hasMatch(token)) {
        return token;
      }
    } on FormatException {
      // Invalid records are discarded.
    }
    await clear();
    return null;
  }

  @override
  Future<void> write(String origin, String token) async {
    await _prepare();
    await _vault.write(
      key: _key,
      value: jsonEncode({'origin': origin, 'token': token}),
    );
  }

  @override
  Future<void> clear() => _vault.delete(key: _key);
}
