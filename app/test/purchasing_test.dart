import 'api_fixture.dart';

import 'dart:convert';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/features/procurement/presentation/mobile_purchasing_page.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets(
    'Receiving sends only delivered quantities and reloads the order',
    (tester) async {
      const outlet = 'outlet-patan-test';
      const csrf = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
      const purchase = 'purchase-local-test';
      const beans = 'stock-coffee-beans-test';
      var received = 0;
      final api = CafeApi(
        origin: Uri.parse('http://127.0.0.1:3001'),
        client: MockClient((request) async {
          final path = request.url.path;
          Object data;
          if (path.endsWith('/auth/login')) {
            return envelopeResponse(
              {
                'data': {
                  'userSlug': 'user-stock-test',
                  'displayName': 'Test Stock Clerk',
                  'roleSlug': 'role-stock-clerk',
                  'outletSlugs': [outlet],
                  'permissions': ['purchase.view', 'purchase.receive'],
                  'csrfToken': csrf,
                  'expiresAt': DateTime.now()
                      .add(const Duration(hours: 1))
                      .toIso8601String(),
                },
              },
              200,
              headers: {'set-cookie': 'cafe_pos_session=$csrf; HttpOnly'},
            );
          }
          if (path.endsWith('/purchasing/orders')) {
            data = [
              {
                'slug': purchase,
                'supplier': 'Local roaster',
                'status': 'approved',
                'version': received == 0 ? 2 : 3,
                'lines': [
                  {
                    'stockSlug': beans,
                    'name': 'Beans',
                    'unit': 'grams',
                    'quantity': 100,
                    'receivedQuantity': received,
                    'costPaisa': 20,
                  },
                ],
              },
            ];
          } else if (path.endsWith('/purchasing/suppliers')) {
            data = [];
          } else if (path.endsWith('/purchasing/orders/$purchase/advance')) {
            expect(request.headers['x-csrf-token'], csrf);
            expect(request.headers['idempotency-key'], hasLength(32));
            expect(jsonDecode(request.body), {
              'action': 'receive',
              'expectedVersion': 2,
              'lines': [
                {'stockSlug': beans, 'quantity': 40},
              ],
            });
            received += 40;
            data = {'slug': purchase, 'status': 'approved', 'version': 3};
          } else {
            fail('Unexpected request to $path');
          }
          return envelopeResponse({'data': data}, 200);
        }),
      );
      addTearDown(api.dispose);
      await api.signIn('stock@example.test', 'fixture password');
      await tester.pumpWidget(
        MaterialApp(
          home: MobilePurchasingPage(
            api: api,
            session: api.session.value!,
            outlet: outlet,
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Beans · 0/100 grams received'), findsOneWidget);
      await tester.tap(find.widgetWithText(FilledButton, 'Receive stock'));
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextFormField), '40');
      await tester.tap(
        find.descendant(
          of: find.byType(AlertDialog),
          matching: find.widgetWithText(FilledButton, 'Receive stock'),
        ),
      );
      await tester.pumpAndSettle();
      expect(received, 40);
      expect(find.text('Beans · 40/100 grams received'), findsOneWidget);
      expect(find.byType(AlertDialog), findsNothing);
    },
  );
}
