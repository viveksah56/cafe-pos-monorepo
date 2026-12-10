# Cafe POS Mobile

The Flutter project has independent Android and iOS targets. Each staff role sees its own shortcuts and authorized outlets. The app uses bottom navigation on phones and a navigation rail on tablets, with light and warm dark themes. Staff can change passwords, sign out across devices, accept invitations, and redeem password reset tokens. Authorized role managers can create or edit a custom role and copy the grants from a preset.

## Run locally

Install Flutter 3.50 and Dart 3.14, start an Android emulator or iOS simulator, and start the Cafe POS API. Run `flutter doctor -v` to check the SDK and device setup. [Backend setup](../backend/README.md#setup) · [Mobile setup](../docs/mobile/setup.md)

From the repository root, run the app in debug mode with the staging flavor.

```bash
cd app
flutter pub get --enforce-lockfile
flutter run --flavor staging
```

The Android emulator uses `http://10.0.2.2:3001` to reach the host. The iOS simulator uses `http://127.0.0.1:3001`. Override `CAFE_POS_API_ORIGIN` for another setup. `CAFE_POS_PUBLIC_ORIGIN` must match the Express `PUBLIC_ORIGIN` used for authenticated writes.

Use `flutter devices` and add `-d <device-id>` if more than one device is available. With the seeded local database, sign in as `admin@gmail.com` using the configured `DEMO_PASSWORD`.

Android permits cleartext requests to the emulator and loopback hosts in debug builds. Staging and production require explicit HTTPS API origins and store the session cookie in the device Keychain or Keystore. On cold start the app checks the stored cookie with the API before restoring staff access. Development sessions stay in memory. The API client uses the server-issued CSRF token on authenticated writes. See [mobile release environments](../docs/mobile/environments.md).

## Features

Open an outlet to see the tools available to your staff role.

| Workspace | Mobile workflows |
| --- | --- |
| Cash counter | Configure menu items, select counter or takeaway, open and close drawers, take cash, open a bill for other tenders, and book a future pickup or delivery. |
| Dining floor | Seat and move parties, manage authorized reservations, send rounds, review table orders, show a scannable table menu QR, and release settled tables. |
| Preparation and fulfillment | Advance station tickets, hand over grouped orders, release scheduled orders to preparation, and complete paid pickup or delivery. |
| Billing and history | Browse paginated bill summaries, split an order, record cash or external tenders, show an amount-specific eSewa QR, verify provider status, preview receipts, and record refunds. |
| Daybook and drawer | Review confirmed, pending, and refunded tenders by payment method. Open or close the selected register drawer, record cash movements, and check the count and variance. |
| Inventory and purchasing | Manage ingredients and recipes, record stock movements, create suppliers and purchase drafts, approve and partially receive purchases, and transfer inventory. |
| Equipment and menu | Manage permitted registers, prep stations, and device enrollment. Add products and update availability. |
| Finance | View outlet activity and sales reports, manage payment gateway profiles, reconcile deposits, and inspect or submit eligible CBMS documents. |
| Platform and staff access | Review businesses and their status, manage role permissions, and inspect paginated audit events. |

The app supports eSewa QR and Khalti checkout when the outlet has an enabled merchant profile. Confirm provider status before issuing a receipt. Guests scan the table menu QR to order in the browser. Mobile printing supports configured network printers. [Payments and billing](../docs/billing.md) · [Supported printers](../docs/mobile/supported-printers.md)

## Verify and build

```bash
dart format --output=none --set-exit-if-changed lib test integration_test
flutter analyze --no-pub
flutter test --no-pub
```

The HTTP client and models live in `lib/core/`. Feature screens live in `lib/features/`. Signed builds require the matching flavor, HTTPS deployment origin, and platform signing configuration. [Mobile release checklist](../docs/mobile/release-checklist.md)
