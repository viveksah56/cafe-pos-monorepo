import 'package:cafepos_mobile/core/config/api_origin.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('release accepts only HTTPS origins', () {
    expect(
      validateAppOrigin('https://pos.example.com/', secure: true).origin,
      'https://pos.example.com',
    );
    for (final insecure in [
      '',
      'http://127.0.0.1:3001',
      'https://localhost',
      'https://127.0.0.1',
      'https://[::1]',
      'https://pos.cafe.local',
      'https://@pos.example.com',
      'https://staff@pos.example.com',
      'https://pos.example.com/api/v2',
      'https://pos.example.com/?key=value',
      'https://pos.example.com/#checkout',
    ]) {
      expect(
        () => validateAppOrigin(insecure, secure: true),
        throwsFormatException,
        reason: insecure,
      );
    }
  });

  test('debug permits a local emulator API', () {
    expect(
      validateAppOrigin('http://10.0.2.2:3001', secure: false).origin,
      'http://10.0.2.2:3001',
    );
  });

  test(
    'development and release resolve explicitly and use safe origin defaults',
    () {
      final debug = AppConfig.resolve(
        environment: '',
        apiOrigin: '',
        publicOrigin: '',
        debug: true,
        developmentHost: '10.0.2.2',
      );
      expect(debug.environment, AppEnvironment.development);
      expect(debug.api.origin, 'http://10.0.2.2:3001');
      expect(debug.publicOrigin, 'http://127.0.0.1:5173');
      final staging = AppConfig.resolve(
        environment: 'staging',
        apiOrigin: 'https://staging.example.test',
        publicOrigin: '',
        debug: false,
      );
      expect(staging.environment, AppEnvironment.staging);
      expect(staging.publicOrigin, staging.api.origin);
      expect(
        () => AppConfig.resolve(
          environment: 'production',
          apiOrigin: '',
          publicOrigin: '',
          debug: false,
        ),
        throwsFormatException,
      );
      expect(
        () => AppConfig.resolve(
          environment: '',
          apiOrigin: 'https://pos.example.test',
          publicOrigin: '',
          debug: false,
        ),
        throwsFormatException,
      );
      expect(
        () => AppConfig.resolve(
          environment: 'development',
          apiOrigin: 'http://localhost',
          publicOrigin: '',
          debug: false,
        ),
        throwsFormatException,
      );
      expect(
        () => validateAppOrigin('http://pos.example.com', secure: false),
        throwsFormatException,
      );
    },
  );
}
