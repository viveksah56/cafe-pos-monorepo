# Android release

The pinned Flutter 3.50.0 toolchain uses compile and target API 36, minimum API 24, Gradle 9.5.0 and NDK 28.2.13676358. The manifest permits internet access and disables backup and release cleartext traffic. Google Play's published requirements specify API 36 for ordinary new phone apps and updates at the time of this review. [Play target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878)

Use the approved credentials in [Signing and secrets](signing-and-secrets.md), then run from the app directory with the approved URL and an increasing build number.

```sh
flutter build apk --release --flavor production --build-number=2 \
  --dart-define=APP_ENV=production --dart-define=CAFE_POS_API_ORIGIN=https://pos.example.com
flutter build appbundle --release --flavor production --build-number=2 \
  --dart-define=APP_ENV=production --dart-define=CAFE_POS_API_ORIGIN=https://pos.example.com
```

For staging, use the staging flavor and APP_ENV=staging. The pipeline checks APK and AAB signatures and compares their signer fingerprints with the approved certificate. Use the AAB for approved Play distribution. Use an APK for direct installation only when its signing relationship permits the intended upgrade. [Play App Signing](https://developer.android.com/studio/publish/app-signing)
