# Mobile signing and secrets

Android signing reads CAFE_POS_ANDROID_STORE_FILE, CAFE_POS_ANDROID_STORE_PASSWORD, CAFE_POS_ANDROID_KEY_ALIAS and CAFE_POS_ANDROID_KEY_PASSWORD. An ignored app/android/key.properties can supply storeFile, storePassword, keyAlias and keyPassword locally. Use an absolute keystore path and the approved environment-specific signing identity. The Play distribution certificate can differ from the upload certificate.

For iOS use an approved distribution P12, its import password and a provisioning profile. CI matches the profile to the Team ID, bundle ID and certificate fingerprint, then imports it into a temporary keychain. Signed iOS bundles contain their embedded provisioning metadata. Standalone profiles, passwords, keystores and temporary keychains are excluded from uploads.

Use required reviewers and protected release tags. Keep all signing material in the approved secret store and out of Dart defines, command logs and the repository.
