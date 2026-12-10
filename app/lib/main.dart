import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'core/api/cafe_api.dart';
import 'core/linking/deep_link_service.dart';
import 'core/linking/deep_link_validator.dart';
import 'core/storage/session_storage.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final config = appConfig();
  final development = config.environment == AppEnvironment.development;
  final api = CafeApi(
    origin: config.api,
    publicOrigin: config.publicOrigin,
    client: http.Client(),
    sessionStorage: development ? null : DeviceSessionStorage(),
    enableDiagnostics: development,
  );
  await api.restoreSession();
  runApp(
    CafePosApp(
      api: api,
      paymentLinks: DeepLinkService(validator: const DeepLinkValidator()),
    ),
  );
}
