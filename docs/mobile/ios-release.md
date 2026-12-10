# iOS release

The deployment target is iOS 15. The CI job selects Xcode 26.3 and the iOS 26 SDK. Use the existing Runner scheme in production and the staging scheme for the separate staging bundle identifier. ATS retains the platform's default restrictions and the Keychain group is app-specific. [Apple upload SDK requirements](https://developer.apple.com/support/upcoming-requirements/requirement-20260428a)

On a Mac with full Xcode, run from the app directory for an unsigned compile check.

```sh
flutter build ios --release --no-codesign \
  --dart-define=APP_ENV=production --dart-define=CAFE_POS_API_ORIGIN=https://pos.example.com
```

For signed artifacts, use the approved profile and certificate through the protected workflow. Production exports for App Store Connect. Staging uses registered-device distribution. The workflow checks the archive and IPA signatures, signer fingerprints, bundle identifier and build number. Review privacy declarations, resolved plugin privacy manifests, age rating and store approvals before any authorized upload. [Apple build upload guidance](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds)
