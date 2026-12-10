part of 'package:cafepos_mobile/core/api/cafe_api.dart';

extension StaffSessionApi on CafeApi {
  Future<void> signIn(String email, String password) async {
    final response = await _send(
      '/auth/login',
      method: 'POST',
      body: {
        'identifier': email,
        'password': password,
        'rememberDevice': _storage != null,
      },
    );
    await _applyAuthResponse(response);
  }

  Future<void> registerTenant({
    required String businessName,
    required String outletName,
    required String timeZone,
    required String currency,
    required String ownerName,
    required String email,
    required String password,
  }) async {
    final response = await _send(
      '/auth/register',
      method: 'POST',
      body: {
        'businessName': businessName,
        'outletName': outletName,
        'timeZone': timeZone,
        'currency': currency,
        'ownerName': ownerName,
        'email': email,
        'password': password,
        'rememberDevice': _storage != null,
      },
    );
    await _applyAuthResponse(response);
  }

  Future<void> _applyAuthResponse(http.Response response) async {
    final value = RegExp(
      r'(?:^|,\s*)cafe_pos_session=([A-Za-z0-9_-]{43})(?:;|,|$)',
    ).firstMatch(response.headers['set-cookie'] ?? '')?.group(1);
    if (value == null) {
      throw const CafeApiException('Cafe Pos did not issue a staff session.');
    }
    final identity = StaffSession.fromJson(_data(response));
    if (_disposed) return;
    await _updateStorage((storage) => storage.write(origin.origin, value))
        .onError((Object _, StackTrace _) {
          throw const CafeApiException(
            'Could not secure the session on this device.',
          );
        });
    if (_disposed) return;
    _cookie = 'cafe_pos_session=$value';
    _setSession(identity);
  }

  void _setSession(StaffSession identity) {
    _expiry?.cancel();
    _expiry = Timer(identity.expiresAt.difference(DateTime.now()), () {
      unawaited(_clearSession().catchError((Object _) {}));
    });
    _session.value = identity;
  }

  Future<void> restoreSession() async {
    if (_storage == null || _cookie != null || _disposed) return;
    try {
      final token = await _storage.read(origin.origin);
      if (_disposed || token == null || _cookie != null) return;
      _cookie = 'cafe_pos_session=$token';
      await refreshSession();
    } on Object {
      // A failed startup request grants no access. An explicit 401 already clears the vault.
      _discardInMemorySession();
    }
  }

  Future<void> refreshSession() async {
    final cookie = _cookie;
    if (cookie == null) return;
    final response = await _send('/auth/session', authenticated: true);
    if (!_disposed && _cookie == cookie) {
      final identity = StaffSession.fromJson(_data(response));
      if (!identity.expiresAt.isAfter(DateTime.now())) {
        await _clearSession();
        return;
      }
      _setSession(identity);
    }
  }

  Future<void> signOut({bool allDevices = false}) async {
    try {
      await _updateStorage((storage) => storage.clear())
          .catchError((Object _) {});
      await _send(
        allDevices ? '/auth/logout-all' : '/auth/logout',
        method: 'POST',
        authenticated: true,
      );
    } on CafeApiException {
      if (_cookie != null) rethrow;
    } finally {
      await _clearSession();
    }
  }

  Future<void> changePassword(String current, String next) async {
    await _send(
      '/auth/password/change',
      method: 'POST',
      authenticated: true,
      body: {'currentPassword': current, 'newPassword': next},
    );
    await _clearSession();
  }

  Future<void> resetPassword(String token, String password) async {
    await _send(
      '/auth/password/reset',
      method: 'POST',
      body: {'resetToken': token, 'newPassword': password},
    );
  }
}
