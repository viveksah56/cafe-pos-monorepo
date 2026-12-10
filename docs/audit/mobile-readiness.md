# Mobile Readiness Verification (QA-002)

**Audit Date:** 2026-12-06  
**Scope:** `app/` (Flutter mobile client)

## 1. Local Toolchain Check
- `flutter --version`: **Not available** (`zsh:1: command not found: flutter`)
- `xcodebuild -version`: **Not available** (`xcode-select` points to `/Library/Developer/CommandLineTools`, not full Xcode)
- **Classification:** `EXTERNAL_BLOCKER` (local machine lacks Flutter SDK, Android SDK, and Xcode).

## 2. Implemented Capabilities (Verified by Source Inspection)
- Design system tokens & responsive phone/tablet navigation (`app/lib/core/design_system/`, `app/lib/core/design/`).
- Secure token storage, API origin configuration, and deep-link validation (`app/test/secure_storage_test.dart`, `app/test/api_origin_test.dart`, `app/test/payments/deep_link_validation_test.dart`).
- Network ESC/POS thermal printing & print queue (`app/lib/core/printing/`, `app/test/printing/`).
- Payment return handling, offline sync, entitlements, purchasing, and preparation modules (`app/test/`).

## 3. Remaining External Blockers
- Run `flutter pub get`, `flutter analyze`, `flutter test`, `flutter build apk --debug`, and `flutter build appbundle --release` in CI (`.github/workflows/mobile-android.yml`) or a workstation with Flutter + Android SDK + release keystore.
- Run iOS archive & signing checks on macOS with full Xcode and Apple Developer Team credentials (`.github/workflows/mobile-ios.yml`).
- Qualify physical ESC/POS printers and live Khalti/eSewa app-return flows on physical Android/iOS devices (`MOB-002`).
