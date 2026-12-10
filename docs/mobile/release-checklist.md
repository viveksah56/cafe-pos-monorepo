# Mobile release checklist

1. Confirm existing application identifiers with the store owners and use the next approved build number.
2. Qualify staging certificates, cookies, CSRF and tenant access under SEC-002. Use authorized staging accounts.
3. Review Flutter doctor output, locked dependencies, analysis, tests and native builds on each release runner.
4. Verify certificate fingerprints and SHA-256 checksums before installing the signed artifacts.
5. On representative Android and iOS devices, verify startup, valid and invalid login, restart, expiry, revocation, offline logout, reinstall and upgrade. Test role and outlet access, billing, subscriptions, network loss and app resume.
6. Run the connected-device staging probe.

```sh
flutter test integration_test/release_smoke_test.dart -d DEVICE_ID --flavor staging \
  --dart-define=APP_ENV=staging --dart-define=CAFE_POS_API_ORIGIN=https://staging.example.com
```

7. Complete privacy declarations and obtain distribution approval. Track physical printing and external provider returns under MOB-002.
