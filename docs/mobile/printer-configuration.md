# Printer Configuration & Routing

Printers are scoped strictly by `(businessSlug, outletSlug)` in `OutletPrinterStore` (`app/lib/core/printing/printer_config.dart`).

- **Approved network destinations:** Only private LAN IPv4 ranges (`10.x.x.x`, `192.168.x.x`, `172.16-31.x.x`) or `.local` mDNS hostnames are permitted.
- **Purposes:** `customerReceipt`, `kitchenTicket`, `barTicket`, `fiscalReceipt`, `creditNote`.
- **UI:** `PrinterSettingsPage` (`app/lib/features/devices/presentation/printer_settings_page.dart`) provides outlet-scoped printer listing and test-print triggers.
