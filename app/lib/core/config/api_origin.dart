import 'package:flutter/foundation.dart';

import 'app_environment.dart';

export 'app_environment.dart';

AppConfig appConfig() => AppConfig.resolve(
  environment: const String.fromEnvironment('APP_ENV'),
  apiOrigin: const String.fromEnvironment('CAFE_POS_API_ORIGIN'),
  publicOrigin: const String.fromEnvironment('CAFE_POS_PUBLIC_ORIGIN'),
  debug: kDebugMode,
  developmentHost: defaultTargetPlatform == TargetPlatform.android
      ? '10.0.2.2'
      : '127.0.0.1',
);

Uri apiOrigin() => appConfig().api;

String cafePublicOrigin(Uri api) {
  const configured = String.fromEnvironment('CAFE_POS_PUBLIC_ORIGIN');
  if (configured.isNotEmpty) {
    return validateAppOrigin(configured, secure: !kDebugMode).origin;
  }
  return kDebugMode ? 'http://127.0.0.1:5173' : api.origin;
}
