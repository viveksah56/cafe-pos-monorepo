import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/storage/session_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'api_fixture.dart';

const host = 'https://pos.example.test';
final fixtureToken = 'a' * 43;

class MemorySessionStorage implements SessionStorage {
  String? origin;
  String? token;

  @override
  Future<void> clear() async {
    origin = null;
    token = null;
  }

  @override
  Future<String?> read(String origin) async =>
      this.origin == origin ? token : null;

  @override
  Future<void> write(String origin, String token) async {
    this.origin = origin;
    this.token = token;
  }
}

class InstallationPreferences implements SharedPreferencesAsync {
  final values = <String, bool>{};

  @override
  Future<bool?> getBool(String key) async => values[key];

  @override
  Future<void> setBool(String key, bool value) async {
    values[key] = value;
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

Map<String, Object> identity({DateTime? expiry}) => {
  'userSlug': 'user-fixture',
  'displayName': 'Fixture staff',
  'roleSlug': 'role-cashier',
  'outletSlugs': ['outlet-fixture'],
  'permissions': ['payment.create'],
  'csrfToken': 'b' * 43,
  'expiresAt': (expiry ?? DateTime.now().add(const Duration(minutes: 20)))
      .toIso8601String(),
};

void main() {
  test('reinstall removes an old vault item and preferences contain only the marker', () async {
    FlutterSecureStorage.setMockInitialValues({
      'cafe-pos-staff-session-v1': '{"origin":"$host","token":"$fixtureToken"}',
    });
    final prefs = InstallationPreferences();
    final storage = DeviceSessionStorage(preferences: prefs);
    expect(await storage.read(host), isNull);
    await storage.write(host, fixtureToken);
    expect(prefs.values, {'cafe-pos-installation-v1': true});
    expect(
      await DeviceSessionStorage(preferences: prefs).read(host),
      fixtureToken,
    );
    expect(await storage.read('https://other.example.test'), isNull);
    expect(await storage.read(host), isNull);
  });

  test('restart retains only the cookie and obtains identity and CSRF from the backend', () async {
    final vault = MemorySessionStorage();
    final login = CafeApi(
      origin: Uri.parse(host),
      sessionStorage: vault,
      client: MockClient((request) async {
        expect(request.url.path, '/api/v2/auth/login');
        return envelopeResponse(
          {'data': identity()},
          200,
          headers: {
            'set-cookie': 'cafe_pos_session=$fixtureToken; Secure; HttpOnly',
          },
        );
      }),
    );
    await login.signIn('staff@example.test', 'fixture-only');
    expect(vault.origin, host);
    expect(vault.token, fixtureToken);
    login.dispose();

    final calls = <String>[];
    final restarted = CafeApi(
      origin: Uri.parse(host),
      sessionStorage: vault,
      client: MockClient((request) async {
        expect(request.headers['cookie'], 'cafe_pos_session=$fixtureToken');
        calls.add(request.url.path);
        if (request.method == 'POST') {
          expect(request.headers['X-CSRF-Token'], 'b' * 43);
          return http.Response('', 204);
        }
        return envelopeResponse({'data': identity()}, 200);
      }),
    );
    addTearDown(restarted.dispose);
    expect(restarted.session.value, isNull);
    await restarted.restoreSession();
    expect(restarted.session.value?.outletSlugs, ['outlet-fixture']);
    await restarted.signOut();
    expect(vault.token, isNull);
    expect(restarted.session.value, isNull);
    expect(calls, ['/api/v2/auth/session', '/api/v2/auth/logout']);
  });

  test('revocation and expiration clear storage, and another origin receives no cookie', () async {
    final vault = MemorySessionStorage();
    await vault.write(host, fixtureToken);
    final other = CafeApi(
      origin: Uri.parse('https://other.example.test'),
      sessionStorage: vault,
      client: MockClient(
        (request) async =>
            fail('A different origin must not receive the saved cookie.'),
      ),
    );
    await other.restoreSession();
    expect(other.session.value, isNull);
    other.dispose();

    for (final status in [401, 200]) {
      await vault.write(host, fixtureToken);
      final api = CafeApi(
        origin: Uri.parse(host),
        sessionStorage: vault,
        client: MockClient((request) async {
          return envelopeResponse({
            'data': identity(expiry: DateTime.utc(2000)),
          }, status);
        }),
      );
      await api.restoreSession();
      expect(api.session.value, isNull);
      expect(vault.token, isNull);
      api.dispose();
    }
  });

  test(
    'logout clears local authentication even if the remote request fails',
    () async {
      final vault = MemorySessionStorage();
      await vault.write(host, fixtureToken);
      final api = CafeApi(
        origin: Uri.parse(host),
        sessionStorage: vault,
        client: MockClient((request) async {
          if (request.method == 'POST') {
            throw http.ClientException('fixture connectivity failure');
          }
          return envelopeResponse({'data': identity()}, 200);
        }),
      );
      addTearDown(api.dispose);
      await api.restoreSession();
      await expectLater(api.signOut(), throwsA(isA<CafeApiException>()));
      expect(api.session.value, isNull);
      expect(vault.token, isNull);
    },
  );
}
