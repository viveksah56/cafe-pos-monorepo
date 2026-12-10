import 'api_fixture.dart';

import 'dart:convert';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/app.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';

const origin = 'http://127.0.0.1:3001';
const publicOrigin = 'http://127.0.0.1:5173';
const sessionToken = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const csrfToken = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

http.Response jsonResponse(
  Map<String, Object?> body, [
  int status = 200,
  Map<String, String> headers = const {},
]) => envelopeResponse(body, status, headers: headers);

void setViewport(WidgetTester tester, Size size) {
  tester.view.devicePixelRatio = 1;
  tester.view.physicalSize = size;
  addTearDown(tester.view.resetDevicePixelRatio);
  addTearDown(tester.view.resetPhysicalSize);
}

void main() {
  testWidgets(
    'Mobile sign-in opens service diagnostics and retries an outage',
    (tester) async {
      setViewport(tester, const Size(390, 844));
      var attempts = 0;
      final client = MockClient((request) async {
        expect(request.url.path, '/api/v2/health/ready');
        if (++attempts == 1) {
          return jsonResponse({
            'title': 'Cafe Pos services are unavailable.',
          }, 503);
        }
        return jsonResponse({
          'data': {'status': 'ready', 'checkedAt': '2026-11-23T10:00:00.000Z'},
        });
      });
      final api = CafeApi(origin: Uri.parse(origin), client: client);
      addTearDown(api.dispose);
      await tester.pumpWidget(CafePosApp(api: api));
      await tester.pumpAndSettle();
      expect(find.text('Staff sign-in'), findsOneWidget);
      await tester.ensureVisible(find.text('Check connection'));
      await tester.tap(find.text('Check connection'));
      await tester.pumpAndSettle();
      expect(find.text('Cafe Pos services are unavailable.'), findsOneWidget);
      await tester.tap(find.text('Try again'));
      await tester.pumpAndSettle();
      expect(find.text('PostgreSQL connected'), findsOneWidget);
      expect(attempts, 2);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('Authenticated phone flow uses scoped cookie, details and logout', (
    tester,
  ) async {
    setViewport(tester, const Size(390, 844));
    var attempts = 0;
    var fetchedDetail = false;
    var signedOut = false;
    final outlet = {
      'slug': 'outlet-patan-fixture',
      'name': 'Patan',
      'timeZone': 'Asia/Kathmandu',
      'currency': 'NPR',
      'businessDate': '2026-11-24',
    };
    final client = MockClient((request) async {
      if (request.url.path == '/api/v2/auth/login') {
        expect(request.headers['origin'], publicOrigin);
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        expect(body['identifier'], 'cashier@example.test');
        expect(body['rememberDevice'], false);
        if (++attempts == 1) {
          return jsonResponse({'title': 'Email or password is incorrect'}, 401);
        }
        return jsonResponse(
          {
            'data': {
              'userSlug': 'user-test-cashier',
              'displayName': 'Test Cashier',
              'roleSlug': 'role-cashier',
              'outletSlugs': [outlet['slug']],
              'stationSlugs': [],
              'permissions': ['outlet.read'],
              'csrfToken': csrfToken,
              'expiresAt': DateTime.now()
                  .add(const Duration(hours: 1))
                  .toIso8601String(),
            },
          },
          200,
          {
            'set-cookie':
                'cafe_pos_session=$sessionToken; Path=/; HttpOnly; SameSite=Lax',
          },
        );
      }
      expect(request.headers['cookie'], 'cafe_pos_session=$sessionToken');
      switch (request.url.path) {
        case '/api/v2/outlets':
          return jsonResponse({
            'data': [outlet],
            'meta': {'nextCursor': null},
          });
        case '/api/v2/outlets/outlet-patan-fixture':
          fetchedDetail = true;
          return jsonResponse({'data': outlet});
        case '/api/v2/auth/logout':
          expect(request.headers['origin'], publicOrigin);
          expect(request.headers['x-csrf-token'], csrfToken);
          signedOut = true;
          return http.Response('', 204);
        default:
          fail('Unexpected request to ${request.url.path}');
      }
    });
    final api = CafeApi(origin: Uri.parse(origin), client: client);
    addTearDown(api.dispose);
    await tester.pumpWidget(CafePosApp(api: api));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField).at(0),
      'cashier@example.test',
    );
    await tester.enterText(
      find.byType(TextFormField).at(1),
      'fixture password',
    );
    await tester.ensureVisible(find.text('Sign in'));
    await tester.tap(find.text('Sign in'));
    await tester.pumpAndSettle();
    expect(find.text('Email or password is incorrect'), findsOneWidget);
    await tester.ensureVisible(find.text('Sign in'));
    await tester.tap(find.text('Sign in'));
    await tester.pumpAndSettle();
    expect(find.byType(NavigationBar), findsOneWidget);
    expect(find.text('Shift workspace'), findsOneWidget);
    expect(find.text('Staff access'), findsNothing);
    await tester.tap(find.text('Browse outlets'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Patan'));
    await tester.pumpAndSettle();
    expect(find.text('Outlet details'), findsOneWidget);
    expect(find.text('2026-11-24'), findsOneWidget);
    expect(fetchedDetail, true);

    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(NavigationDestination, 'Account'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Sign out'));
    await tester.tap(find.text('Sign out'));
    await tester.pumpAndSettle();
    await tester.tap(
      find.descendant(
        of: find.byType(AlertDialog),
        matching: find.text('Sign out'),
      ),
    );
    await tester.pumpAndSettle();
    expect(signedOut, true);
    expect(find.text('Staff sign-in'), findsOneWidget);
    expect(find.text('Shift workspace'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Tablet workspace uses a rail and shows the owner staff view', (
    tester,
  ) async {
    setViewport(tester, const Size(1024, 768));
    final client = MockClient((request) async {
      switch (request.url.path) {
        case '/api/v2/auth/login':
          return jsonResponse(
            {
              'data': {
                'userSlug': 'user-test-owner',
                'displayName': 'Test Owner',
                'roleSlug': 'role-owner',
                'outletSlugs': [],
                'permissions': ['outlet.read', 'staff.view', 'roles.view'],
                'csrfToken': csrfToken,
                'expiresAt': DateTime.now()
                    .add(const Duration(hours: 1))
                    .toIso8601String(),
              },
            },
            200,
            {'set-cookie': 'cafe_pos_session=$sessionToken; HttpOnly'},
          );
        case '/api/v2/outlets':
          return jsonResponse({
            'data': [],
            'meta': {'nextCursor': null},
          });
        case '/api/v2/staff/memberships':
          return jsonResponse({
            'data': [
              {
                'slug': 'user-owner-test',
                'displayName': 'Test Owner',
                'roleSlug': 'role-owner',
                'status': 'active',
                'outletSlugs': [],
              },
            ],
            'meta': {'nextCursor': null},
          });
        case '/api/v2/roles':
          return jsonResponse({
            'data': [
              {
                'slug': 'role-owner',
                'name': 'Owner',
                'permissions': ['staff.view'],
              },
            ],
            'meta': {'nextCursor': null},
          });
        default:
          fail('Unexpected request to ${request.url.path}');
      }
    });
    final api = CafeApi(origin: Uri.parse(origin), client: client);
    addTearDown(api.dispose);
    await api.signIn('owner@example.test', 'fixture password');
    await tester.pumpWidget(CafePosApp(api: api));
    await tester.pumpAndSettle();
    expect(find.byType(NavigationRail), findsOneWidget);
    await tester.tap(find.text('Staff access'));
    await tester.pumpAndSettle();
    expect(find.text('Owner · Active'), findsOneWidget);
    await tester.tap(find.text('Roles'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Owner'));
    await tester.pumpAndSettle();
    expect(find.text('staff.view'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
