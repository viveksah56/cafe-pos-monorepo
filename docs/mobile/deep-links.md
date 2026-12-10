# Deep Links & Return URLs

`DeepLinkValidator` (`app/lib/core/linking/deep_link_validator.dart`) and `DeepLinkService` (`app/lib/core/linking/deep_link_service.dart`) handle cold-start and active-app payment returns:

- **Custom scheme:** `cafepos://payment-return?provider=<khalti|esewa>&outlet=<slug>&tender=<slug>`
- **Universal / App Links:** `https://<approved-host>/payment-return?...`
- **Native registration:**
  - Android: `<intent-filter>` on `MainActivity` in `app/android/app/src/main/AndroidManifest.xml`.
  - iOS: `CFBundleURLTypes` (`cafepos`) in `app/ios/Runner/Info.plist`.
- All query parameters (`status`, `pidx`, `transaction_uuid`) are treated as untrusted hints; backend verification is always authoritative.
