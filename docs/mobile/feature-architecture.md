# Flutter feature architecture

`main.dart` starts the HTTP client and delegates session-aware rendering to `app.dart`. Core code owns the shared network transport, configuration, design, and app-wide data models. The transport retains the session cookie in memory and clears stale sessions after a 401.

Each feature places screens and widgets in `presentation/` and places models or API operations in `data/` when needed. Billing owns the fiscal preview and thermal receipt. Payments owns merchant settings, settlement, the eSewa payment QR and Khalti checkout. Inventory, procurement, kitchen and reporting have dedicated screens. Workspace composes outlet-scoped features according to the authenticated role.

See the [actual Flutter tree](../structure/mobile.md) and [widget verification](../testing/mobile-testing.md).
