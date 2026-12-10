# Cafe POS — UI Language Audit (`UI-003`)

**Date:** 2026-12-04  
**Scope:** React (`frontend/src/`) and Flutter (`app/lib/features/`).

## 1. Audited & Updated Strings

| Location | Previous Text | Updated Text |
|---|---|---|
| `frontend/src/lib/api.ts` | Raw `error.message` passthrough only | Maps `INSUFFICIENT_STOCK`, `REGISTER_NOT_OPEN`, `DRAWER_NOT_OPEN`, `PAYMENT_REQUIRES_REVIEW`, `ORDER_VERSION_CONFLICT`, `TABLE_CHANGED`, `DRAWER_CHANGED`, `BILL_NOT_SETTLED`, `TENANT_ACCESS_DENIED`, `SUBSCRIPTION_LIMIT_EXCEEDED`, `NETWORK_ERROR`, `REQUEST_TIMEOUT` via `frontend/src/locales/en/common.json` |
| `frontend/src/features/cash-register/pages/daybook-page.tsx` | `Tender reconciliation` | `Payment summary` |
| `frontend/src/features/payments/pages/payment-review-page.tsx` | `Reconciliation actions (...)` | `Payment checks (...)` |
| `frontend/src/features/dashboards/pages/dashboards-page.tsx` | `Tenant Businesses` | `Businesses` |
| `frontend/src/features/platform/pages/platform-admin-dashboard.tsx` | `Tenant Restaurants` | `Businesses` |
| `frontend/src/features/subscriptions/components/pricing-card.tsx` | `Procurement & POs` | `Purchasing & POs` |
| `app/lib/features/cash_register/presentation/mobile_daybook_page.dart` | `Tender reconciliation` | `Payment summary` |
| `app/lib/features/workspace/navigation/outlet_modules.dart` | `Tender totals and cash count` | `Payment totals and cash count` |
| `app/lib/features/payments/presentation/payment_return_page.dart` | `Tender: ${result.tenderSlug}` | `Payment ID: ${result.tenderSlug}` |

## 2. Localization Scaffolding Added

- `frontend/src/locales/en/common.json` (terminology + friendly error dictionary)
- `frontend/src/locales/ne/common.json` (Nepali terminology scaffold)

## 3. Remaining Items / Notes

- Internal TypeScript/Dart type names (`Tender`, `Entitlements`, `ProcurementPage`) are preserved internally so backend contracts, permission keys, and API modules stay unchanged.
- Flutter `flutter test` could not be executed in this environment because the Flutter SDK is not installed locally.
