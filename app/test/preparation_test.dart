import 'api_fixture.dart';

import 'dart:convert';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/features/kitchen/presentation/prep_page.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('Preparation only advances the selected station ticket', (
    tester,
  ) async {
    const cookie = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
    const csrf = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
    const outlet = 'outlet-patan-test';
    const station = 'station-bar-test';
    const slug = 'ticket-latte-test';
    var advanced = false;
    final client = MockClient((request) async {
      final path = request.url.path;
      Object data;
      if (path.endsWith('/auth/login')) {
        return envelopeResponse(
          {
            'data': {
              'userSlug': 'user-barista-test',
              'displayName': 'Test Barista',
              'roleSlug': 'role-kitchen',
              'outletSlugs': [outlet],
              'stationSlugs': [station],
              'permissions': [
                'outlet.read',
                'station.view',
                'ticket.view',
                'ticket.advance',
              ],
              'csrfToken': csrf,
              'expiresAt': DateTime.now()
                  .add(const Duration(hours: 1))
                  .toIso8601String(),
            },
          },
          200,
          headers: {'set-cookie': 'cafe_pos_session=$cookie; HttpOnly'},
        );
      }
      expect(request.headers['cookie'], 'cafe_pos_session=$cookie');
      if (path.endsWith('/prep/stations')) {
        data = [
          {'slug': station, 'name': 'Espresso bar'},
        ];
      } else if (path.endsWith('/prep/stations/$station/tickets')) {
        data = [
          {
            'slug': slug,
            'orderNumber': '0001',
            'version': advanced ? 2 : 1,
            'status': advanced ? 'preparing' : 'queued',
            'items': [
              {
                'name': 'Latte',
                'quantity': 1,
                'modifierNames': ['Oat milk'],
                'notes': 'Extra hot',
              },
            ],
          },
        ];
      } else if (path.endsWith('/prep/tickets/$slug/advance')) {
        expect(request.method, 'POST');
        expect(request.headers['x-csrf-token'], csrf);
        expect(request.headers['idempotency-key'], hasLength(32));
        expect(jsonDecode(request.body), {
          'expectedVersion': 1,
          'action': 'start',
        });
        advanced = true;
        data = {'slug': slug};
      } else {
        fail('Unexpected request to $path');
      }
      return envelopeResponse({'data': data}, 200);
    });
    final api = CafeApi(
      origin: Uri.parse('http://127.0.0.1:3001'),
      client: client,
    );
    addTearDown(api.dispose);
    await api.signIn('barista@example.test', 'test password');
    await tester.pumpWidget(
      MaterialApp(
        home: PrepPage(api: api, outlet: outlet, session: api.session.value!),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Extra hot'), findsOneWidget);
    await tester.tap(find.text('Start preparation'));
    await tester.pumpAndSettle();
    expect(advanced, isTrue);
    expect(find.text('Mark ready'), findsOneWidget);
    expect(find.text('Hand over'), findsNothing);
    await tester.pumpWidget(const SizedBox());
  });
}
