# Mobile release workflows

Dispatch **Signed Android release artifacts** or **Signed iOS release artifacts** on an approved mobile-v tag. Choose staging or production and enter the approved increasing build number for that platform. The app version comes from app/pubspec.yaml. Configure required reviewers and tag restrictions on each GitHub Environment before dispatch.

| Platform | Environments | Variables | Secrets |
| --- | --- | --- | --- |
| Android | mobile-android-staging, mobile-android-production | CAFE_POS_API_ORIGIN, optional CAFE_POS_PUBLIC_ORIGIN, ANDROID_CERT_SHA256 | ANDROID_KEYSTORE_BASE64, ANDROID_STORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD |
| iOS | mobile-ios-staging, mobile-ios-production | Both origin variables, IOS_TEAM_ID, IOS_CERT_SHA256 | IOS_DISTRIBUTION_P12_BASE64, IOS_DISTRIBUTION_P12_PASSWORD, IOS_PROVISION_BASE64 |

Certificate fingerprints must be 64 hexadecimal characters without separators. The workflows install locked dependencies, check Flutter, build native artifacts, verify signatures and upload designated outputs along with version, build, commit and checksum evidence. They have no store publishing step. Artifact access follows repository permissions.
