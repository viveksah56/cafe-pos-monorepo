import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import 'package:cafepos_mobile/features/staff/data/models/access_role.dart';
import 'package:cafepos_mobile/features/audit/data/models/audit_log.dart';
import 'package:cafepos_mobile/features/outlets/data/models/outlet.dart';

import '../models/operation_models.dart';

import 'package:cafepos_mobile/features/staff/data/models/staff_membership.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';

import '../config/api_origin.dart';
import '../storage/session_storage.dart';
import '../errors/error_mapper.dart';
import '../errors/network_exception.dart';
import 'api_error.dart';
import 'api_response.dart';

export '../config/api_origin.dart';
export 'api_error.dart';
export 'api_response.dart';

part '../../features/auth/data/staff_session_api.dart';
part '../../features/staff/data/staff_access_api.dart';
part '../../features/outlets/data/outlets_api.dart';
part '../../features/audit/data/audit_api.dart';
part '../../features/reports/data/reports_api.dart';

final class CafeApi {
  CafeApi({
    required this.origin,
    required this.client,
    String? publicOrigin,
    SessionStorage? sessionStorage,
    this.enableDiagnostics = kDebugMode,
  }) : _storage = sessionStorage,
       publicOrigin = publicOrigin == null
           ? cafePublicOrigin(origin)
           : validateAppOrigin(publicOrigin, secure: !kDebugMode).origin {
    validateAppOrigin(origin.toString(), secure: !kDebugMode);
  }

  final Uri origin;
  final http.Client client;
  final String publicOrigin;
  final bool enableDiagnostics;
  final SessionStorage? _storage;
  Future<void> _storageWrites = Future<void>.value();
  bool _disposed = false;
  final _session = ValueNotifier<StaffSession?>(null);
  ValueListenable<StaffSession?> get session => _session;
  final _entitlementRevision = ValueNotifier<int>(0);
  ValueListenable<int> get entitlementRevision => _entitlementRevision;
  String? _cookie;
  Timer? _expiry;

  Future<void> _updateStorage(Future<void> Function(SessionStorage) update) {
    final storage = _storage;
    if (storage == null) return Future<void>.value();
    final next = _storageWrites.then((_) => update(storage));
    _storageWrites = next.catchError((Object _) {});
    return next;
  }

  void _discardInMemorySession() {
    _expiry?.cancel();
    _cookie = null;
    if (!_disposed) _session.value = null;
  }

  Future<void> _clearSession() async {
    _discardInMemorySession();
    try {
      await _updateStorage((storage) => storage.clear());
    } on Object {
      throw const CafeApiException(
        'Could not remove the stored session from this device.',
      );
    }
  }

  void dispose() {
    _disposed = true;
    _expiry?.cancel();
    client.close();
    _session.dispose();
    _entitlementRevision.dispose();
  }

  Future<http.Response> _send(
    String path, {
    String method = 'GET',
    Map<String, dynamic>? body,
    bool authenticated = false,
    String? commandKey,
  }) async {
    final cookie = authenticated ? _cookie : null;
    if (authenticated && cookie == null) {
      throw const CafeApiException('Sign in to continue.');
    }
    final request = http.Request(method, origin.resolve('/api/v2$path'))
      ..followRedirects = false
      ..headers['Accept'] = 'application/json';
    if (method != 'GET') {
      request.headers['Origin'] = publicOrigin;
      if (authenticated) {
        request.headers['X-CSRF-Token'] = _session.value!.csrfToken;
      }
    }
    if (cookie != null) request.headers['Cookie'] = cookie;
    if (commandKey != null) request.headers['Idempotency-Key'] = commandKey;
    if (body != null) {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode(body);
    }

    final http.Response response;
    try {
      response = await client
          .send(request)
          .then(http.Response.fromStream)
          .timeout(const Duration(seconds: 8));
    } on TimeoutException {
      throw const CafeNetworkException.timeout();
    } on http.ClientException {
      throw const CafeNetworkException.unavailable();
    }
    if (response.statusCode >= 200 && response.statusCode < 300) {
      return response;
    }
    if (response.statusCode == 401 && authenticated && _cookie == cookie) {
      await _clearSession();
    }
    final error = responseError(response);
    if (authenticated &&
        !path.endsWith('/entitlements') &&
        const {
          'SUBSCRIPTION_REQUIRED',
          'SUBSCRIPTION_EXPIRED',
          'SUBSCRIPTION_SUSPENDED',
          'FEATURE_NOT_AVAILABLE',
          'ENTITLEMENT_CONFIGURATION_INVALID',
          'PLAN_OUTLET_LIMIT_REACHED',
          'PLAN_STAFF_LIMIT_REACHED',
          'PLAN_REGISTER_LIMIT_REACHED',
          'PLAN_DEVICE_LIMIT_REACHED',
        }.contains(error.code)) {
      _entitlementRevision.value++;
    }
    throw error;
  }

  ApiResponse<Object?> _envelope(http.Response response) {
    final envelope = decodeApiResponse(response);
    if (!envelope.status.success) throw protocolError(response);
    return envelope;
  }

  PosJson _data(http.Response response) {
    final data = _envelope(response).data;
    if (data is PosJson) return data;
    throw protocolError(response);
  }

  List<PosJson> _rows(http.Response response, Object? data) {
    if (data is List && data.every((item) => item is PosJson)) {
      return data.cast<PosJson>();
    }
    throw protocolError(response);
  }

  Future<DateTime> checkReadiness() async {
    final data = _data(await _send('/health/ready'));
    if (data case {'status': 'ready', 'checkedAt': final String time}) {
      return DateTime.parse(time);
    }
    throw const CafeApiException('Unexpected Cafe Pos readiness response.');
  }

  Future<List<T>> _list<T>(
    String path,
    T Function(Map<String, dynamic>) parse,
  ) async {
    final result = <T>[];
    final cursors = <String>{};
    String? cursor;
    do {
      final suffix = cursor == null
          ? ''
          : '&cursor=${Uri.encodeQueryComponent(cursor)}';
      final separator = path.contains('?') ? '&' : '?';
      final response = await _send(
        '$path${separator}limit=100$suffix',
        authenticated: true,
      );
      final envelope = _envelope(response);
      result.addAll(_rows(response, envelope.data).map(parse));
      cursor = envelope.meta.nextCursor;
      if (cursor != null && !cursors.add(cursor)) {
        throw const CafeApiException('Cafe Pos returned a repeated page.');
      }
    } while (cursor != null);
    return result;
  }

  Future<PosJson> staffRead(String path) async =>
      _data(await _send(path, authenticated: true));

  Future<ApiResponse<Object?>> staffEnvelope(String path) async =>
      _envelope(await _send(path, authenticated: true));

  String newCommandKey() {
    final random = Random.secure();
    return base64UrlEncode(List.generate(24, (_) => random.nextInt(256)));
  }

  String _outletPath(String outlet, String path) =>
      '/outlets/${Uri.encodeComponent(outlet)}$path';

  Future<List<PosJson>> operationList(String outlet, String path) =>
      _readRows(_outletPath(outlet, path));

  Future<ApiResponse<Object?>> operationEnvelope(String outlet, String path) =>
      staffEnvelope(_outletPath(outlet, path));

  Future<PosJson> operationRead(String outlet, String path) async =>
      _data(await _send(_outletPath(outlet, path), authenticated: true));

  Future<Uint8List> operationPdf(String outlet, String path) async {
    final response = await _send(
      _outletPath(outlet, path),
      authenticated: true,
    );
    if (!(response.headers['content-type']?.startsWith('application/pdf') ??
        false)) {
      throw const CafeApiException('Unexpected fiscal PDF response.');
    }
    return response.bodyBytes;
  }

  Future<List<PosJson>> _readRows(String path) async {
    final response = await _send(path, authenticated: true);
    return _rows(response, _envelope(response).data);
  }

  Future<PosJson> operationWrite(
    String outlet,
    String path,
    PosJson body, {
    required String key,
    String method = 'POST',
  }) => staffWrite(_outletPath(outlet, path), body, key: key, method: method);

  Future<PosJson> staffWrite(
    String path,
    PosJson body, {
    required String key,
    String method = 'POST',
  }) async {
    final response = await _send(
      path,
      method: method,
      body: method == 'DELETE' ? null : body,
      authenticated: true,
      commandKey: key,
    );
    if (response.statusCode == 204) return {};
    final data = _envelope(response).data;
    if (data == null) return {};
    if (data is PosJson) return data;
    throw protocolError(response);
  }
}
