# Secure staff sessions

Staging and production store the native staff session token with flutter_secure_storage. Android uses Keystore-backed encryption. The iOS Keychain value is device-only, available when unlocked, and excluded from iCloud synchronization. The record is bound to the normalized API origin. The app fetches identity, permissions and CSRF from the backend before restoring access. [Flutter secure storage documentation](https://pub.dev/documentation/flutter_secure_storage/latest/)

A non-sensitive installation marker in local preferences invalidates old Keychain data after reinstall. Expiry, revocation, password change and logout clear the local session. Logout deletes the saved session even if the server cannot be reached. In that case remote revocation remains pending. Development keeps sessions in memory. Android backup and device-transfer rules exclude session data.

Signed-device testing still needs to verify platform-backed storage after restart, upgrade and reinstall.
