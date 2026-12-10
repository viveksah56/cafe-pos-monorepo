# API standardization file inventory

Paths are relative to the project root. Generated build outputs and installed dependencies are excluded.

## Created (41)

- `app/lib/core/api/api_field_error.dart`
- `app/lib/core/api/api_meta.dart`
- `app/lib/core/api/api_response.dart`
- `app/lib/core/api/api_status.dart`
- `app/lib/core/api/pagination_meta.dart`
- `app/lib/core/errors/api_exception.dart`
- `app/lib/core/errors/error_mapper.dart`
- `app/lib/core/errors/network_exception.dart`
- `app/test/api_fixture.dart`
- `app/test/api_response_test.dart`
- `backend/src/error/error.codes.ts`
- `backend/src/error/error.types.ts`
- `backend/src/error/validation.error.ts`
- `backend/src/modules/auth/auth.constants.ts`
- `backend/src/modules/catalog/catalog.constants.ts`
- `backend/src/modules/orders/orders.constants.ts`
- `backend/src/shared/http/api-response.ts`
- `backend/src/shared/http/api-response.types.ts`
- `backend/src/shared/http/index.ts`
- `backend/src/shared/http/pagination.types.ts`
- `backend/src/shared/http/response.codes.ts`
- `backend/src/shared/types/express.d.ts`
- `backend/test/response-fixture.ts`
- `backend/test/unit/pagination.test.ts`
- `docs/api/error-handling.md`
- `docs/api/pagination.md`
- `docs/api/response-codes.md`
- `docs/api/response-exceptions.md`
- `docs/api/response-format.md`
- `docs/backend/global-response-architecture.md`
- `docs/frontend/api-integration.md`
- `docs/mobile/api-integration.md`
- `docs/refactoring/api-response-inventory.md`
- `docs/refactoring/api-response-migration.md`
- `frontend/src/lib/api-error.ts`
- `frontend/src/shared/api/api-error.types.ts`
- `frontend/src/shared/api/api-response.types.ts`
- `frontend/src/shared/api/index.ts`
- `frontend/src/shared/api/pagination.types.ts`
- `frontend/src/shared/api/response-parser.ts`
- `frontend/test/api-response.test.ts`

## Modified (103)

- `app/lib/core/api/api_error.dart`
- `app/lib/core/api/cafe_api.dart`
- `app/lib/features/audit/data/audit_api.dart`
- `app/lib/features/auth/data/staff_session_api.dart`
- `app/lib/features/billing/data/fiscal_service.dart`
- `app/lib/features/billing/presentation/mobile_billing_page.dart`
- `app/lib/features/billing/presentation/mobile_fiscal_page.dart`
- `app/lib/features/payments/presentation/mobile_gateways_page.dart`
- `app/lib/features/reports/presentation/mobile_sales_pages.dart`
- `app/lib/features/staff/data/staff_access_api.dart`
- `app/test/mobile_sync_test.dart`
- `app/test/preparation_test.dart`
- `app/test/purchasing_test.dart`
- `app/test/widget_test.dart`
- `backend/src/app.ts`
- `backend/src/config/env.ts`
- `backend/src/error/app.error.ts`
- `backend/src/error/error-handler.ts`
- `backend/src/error/error-normalizer.ts`
- `backend/src/error/not-found.ts`
- `backend/src/error/prisma.error.ts`
- `backend/src/middleware/request-context.middleware.ts`
- `backend/src/modules/access-control/roles.controller.ts`
- `backend/src/modules/audit/audit.controller.ts`
- `backend/src/modules/auth/auth.controller.ts`
- `backend/src/modules/billing/bills/billing.controller.ts`
- `backend/src/modules/billing/fiscal/fiscal.controller.ts`
- `backend/src/modules/billing/receipts/receipts.controller.ts`
- `backend/src/modules/cash-register/cash.controller.ts`
- `backend/src/modules/cash-register/register.controller.ts`
- `backend/src/modules/catalog/catalog.controller.ts`
- `backend/src/modules/devices/device.controller.ts`
- `backend/src/modules/equipment/equipment.controller.ts`
- `backend/src/modules/guest-ordering/guest.controller.ts`
- `backend/src/modules/health/health.controller.ts`
- `backend/src/modules/inventory/stock.controller.ts`
- `backend/src/modules/inventory/transfers/transfers.controller.ts`
- `backend/src/modules/kitchen/expo/expo.controller.ts`
- `backend/src/modules/kitchen/prep.controller.ts`
- `backend/src/modules/orders/counter-sales.controller.ts`
- `backend/src/modules/orders/holds/holds.controller.ts`
- `backend/src/modules/orders/scheduled/scheduled.controller.ts`
- `backend/src/modules/outlets/outlets.controller.ts`
- `backend/src/modules/outlets/outlets.service.ts`
- `backend/src/modules/payments/checkout/checkout-link.ts`
- `backend/src/modules/payments/checkout/checkout.controller.ts`
- `backend/src/modules/payments/gateways/esewa/esewa.adapter.ts`
- `backend/src/modules/payments/gateways/khalti/khalti.adapter.ts`
- `backend/src/modules/payments/merchant-config/merchant-config.controller.ts`
- `backend/src/modules/payments/payments.constants.ts`
- `backend/src/modules/payments/settlements/settlements.controller.ts`
- `backend/src/modules/payments/tenders/floor-cash.controller.ts`
- `backend/src/modules/payments/tenders/tenders.controller.ts`
- `backend/src/modules/platform/platform.controller.ts`
- `backend/src/modules/procurement/procurement.controller.ts`
- `backend/src/modules/reports/dashboards/dashboard.controller.ts`
- `backend/src/modules/reports/outlet-summary/outlet-summary.controller.ts`
- `backend/src/modules/reports/sales/sales-report.controller.ts`
- `backend/src/modules/staff/staff.controller.ts`
- `backend/src/modules/suppliers/suppliers.controller.ts`
- `backend/src/modules/tables/floor.controller.ts`
- `backend/src/modules/tenants/business.controller.ts`
- `backend/src/shared/http/pagination.ts`
- `backend/src/shared/validation/input.ts`
- `backend/test/integration/audit.integration.test.ts`
- `backend/test/integration/auth.integration.test.ts`
- `backend/test/integration/counter.integration.test.ts`
- `backend/test/integration/tenant.integration.test.ts`
- `backend/test/unit/http-errors.test.ts`
- `docs/api/README.md`
- `docs/api/openapi.json`
- `docs/refactoring/changed-files.md`
- `docs/refactoring/validation-results.md`
- `docs/structure/backend.md`
- `docs/structure/docs.md`
- `docs/structure/frontend.md`
- `docs/structure/mobile.md`
- `docs/structure/project.md`
- `frontend/package.json`
- `frontend/src/features/audit/api/audit.api.ts`
- `frontend/src/features/audit/hooks/use-audit.ts`
- `frontend/src/features/auth/api/auth.api.ts`
- `frontend/src/features/auth/pages/sign-in.tsx`
- `frontend/src/features/billing/api/billing.api.ts`
- `frontend/src/features/billing/api/fiscal.api.ts`
- `frontend/src/features/billing/api/receipts.api.ts`
- `frontend/src/features/billing/pages/billing-page.tsx`
- `frontend/src/features/dashboards/api/dashboard.api.ts`
- `frontend/src/features/guest-ordering/api/guest.api.ts`
- `frontend/src/features/outlets/api/outlets.api.ts`
- `frontend/src/features/outlets/hooks/use-outlets.ts`
- `frontend/src/features/payments/api/merchant-config.api.ts`
- `frontend/src/features/payments/api/payments.api.ts`
- `frontend/src/features/platform/api/platform.api.ts`
- `frontend/src/features/pos/api/counter.api.ts`
- `frontend/src/features/pos/pages/counter-page.tsx`
- `frontend/src/features/reports/api/reports.api.ts`
- `frontend/src/features/reports/pages/finance-page.tsx`
- `frontend/src/features/staff/api/staff.api.ts`
- `frontend/src/features/staff/pages/staff-page.tsx`
- `frontend/src/features/tenants/api/business.api.ts`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/query-client.ts`

## Removed (0)

None.

## Repository review follow-up

- Added a shared settlement scope and amended settlement listing, unmatched transactions, and reconciliation under `backend/src/modules/payments/settlements/`.
- Extended the tenancy test for historical tender rows with inconsistent parent ownership.
- Updated Compose API compatibility and readiness settings and added frontend tests and Prisma validation to CI.
- Added the mounted route index and code review report. Updated OpenAPI, the schema catalog, deployment and security guides, file relocation mappings, and validation records. Regenerated the source trees.
- Interactive Git cleanup removed no files.

## API response verification follow-up

- Added `backend/test/unit/api-response.test.ts` for the shared response helpers.
- Modified the backend response writer to enforce a defined payload. Updated the Web and Flutter response parsers, merchant forms, and tests.
- Extended OpenAPI error media and rate-limit responses and updated API integration and validation documentation.
- Removed no files.
