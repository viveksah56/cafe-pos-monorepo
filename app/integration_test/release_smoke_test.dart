import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/main.dart' as app;
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('staging app starts and reaches its HTTPS API', (tester) async {
    final config = appConfig();
    expect(config.environment, AppEnvironment.staging);
    final api = CafeApi(
      origin: config.api,
      publicOrigin: config.publicOrigin,
      client: http.Client(),
    );
    addTearDown(api.dispose);
    await tester.runAsync(() async {
      expect(await api.checkReadiness(), isA<DateTime>());
      await app.main();
    });
    await tester.pumpAndSettle();
    // Accept a cold sign-in or an already verified session on a tester-owned device.
    expect(find.text('Cafe Pos', findRichText: true), findsWidgets);
    expect(find.text('Check connection'), findsNothing);
  });
}
