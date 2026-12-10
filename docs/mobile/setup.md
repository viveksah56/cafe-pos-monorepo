# Mobile setup

Use a Flutter SDK with Dart compatible with [pubspec.yaml](../../app/pubspec.yaml). Run `flutter pub get --enforce-lockfile` in `app/`, then run the [mobile checks](../testing/mobile-testing.md).

The local Android emulator reaches the host at `10.0.2.2:3001`; iOS simulator uses `127.0.0.1:3001`. Set `CAFE_POS_API_ORIGIN` and `CAFE_POS_PUBLIC_ORIGIN` using Dart defines when targeting a reachable staging or production server.
