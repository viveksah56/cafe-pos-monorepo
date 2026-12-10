# File moves and extractions

Historical source paths are retained. Destinations are updated to their current files where the mapping can be verified. Split rows list multiple destinations.

| Old path | New path | Reason |
| --- | --- | --- |
| `app/lib/features/operations/counter_page.dart` | `app/lib/features/pos/presentation/counter_page.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/mobile_admin_pages.dart` | `app/lib/features/equipment/presentation/mobile_equipment_page.dart`<br>`app/lib/features/catalog/presentation/mobile_menu_page.dart`<br>`app/lib/features/kitchen/presentation/mobile_handoff_page.dart` | Split the administrative screens into their respective features |
| `app/lib/features/operations/mobile_billing_page.dart` | `app/lib/features/billing/presentation/mobile_billing_page.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/mobile_daybook_page.dart` | `app/lib/features/cash_register/presentation/mobile_daybook_page.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/mobile_finance_pages.dart` | `app/lib/features/billing/presentation/mobile_fiscal_page.dart`<br>`app/lib/features/reports/presentation/mobile_sales_pages.dart`<br>`app/lib/features/payments/presentation/mobile_settlements_page.dart` | Split fiscal documents, reports and payment reconciliation into their respective features |
| `app/lib/features/operations/mobile_fiscal_preview.dart` | `app/lib/features/billing/presentation/mobile_fiscal_preview.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/mobile_floor_page.dart` | `app/lib/features/tables/presentation/mobile_floor_page.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/mobile_fulfillment_page.dart` | `app/lib/features/orders/presentation/mobile_fulfillment_page.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/mobile_gateways_page.dart` | `app/lib/features/payments/presentation/mobile_gateways_page.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/mobile_payment_qr.dart` | `app/lib/features/payments/presentation/widgets/mobile_payment_qr.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/mobile_stock_pages.dart` | `app/lib/features/inventory/presentation/mobile_inventory_page.dart`<br>`app/lib/features/inventory/presentation/mobile_transfers_page.dart`<br>`app/lib/features/procurement/presentation/mobile_purchasing_page.dart` | Assign purchases and stock actions to their actual features |
| `app/lib/features/operations/ops_screen.dart` | `app/lib/features/workspace/presentation/ops_screen.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/prep_page.dart` | `app/lib/features/kitchen/presentation/prep_page.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/services/fiscal_service.dart` | `app/lib/features/billing/data/fiscal_service.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/features/operations/thermal_receipt.dart` | `app/lib/features/billing/presentation/widgets/thermal_receipt.dart` | Assign the file to the domain that owns its behavior |
| `app/lib/main.dart` | `app/lib/app.dart` | Extract session-aware rendering from the entry point |
| `backend/prisma/counter-fixtures.ts` | `backend/prisma/seeds/counter-fixtures.ts` | Keep seed entry point and fixtures together |
| `backend/prisma/models/audit_logs.prisma` | `backend/prisma/models/audit/audit_logs.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/bill_items.prisma` | `backend/prisma/models/billing/bill_items.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/billing_refunds.prisma` | `backend/prisma/models/payments/billing_refunds.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/billing_settlements.prisma` | `backend/prisma/models/payments/billing_settlements.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/billing_tenders.prisma` | `backend/prisma/models/payments/billing_tenders.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/bills.prisma` | `backend/prisma/models/billing/bills.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/businesses.prisma` | `backend/prisma/models/tenancy/businesses.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/command_results.prisma` | `backend/prisma/models/shared/command_results.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/devices.prisma` | `backend/prisma/models/devices/devices.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/dining_tables.prisma` | `backend/prisma/models/tables/dining_tables.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/drawer_movements.prisma` | `backend/prisma/models/cash-register/drawer_movements.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/drawers.prisma` | `backend/prisma/models/cash-register/drawers.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/fiscal_documents.prisma` | `backend/prisma/models/billing/fiscal_documents.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/guest_orders.prisma` | `backend/prisma/models/guest-ordering/guest_orders.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/held_orders.prisma` | `backend/prisma/models/orders/held_orders.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/invoices.prisma` | `backend/prisma/models/billing/invoices.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/modifiers.prisma` | `backend/prisma/models/catalog/modifiers.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/order_lines.prisma` | `backend/prisma/models/orders/order_lines.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/orders.prisma` | `backend/prisma/models/orders/orders.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/outlet_memberships.prisma` | `backend/prisma/models/tenancy/outlet_memberships.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/outlet_payment_gateways.prisma` | `backend/prisma/models/payments/outlet_payment_gateways.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/outlet_sequences.prisma` | `backend/prisma/models/tenancy/outlet_sequences.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/outlets.prisma` | `backend/prisma/models/tenancy/outlets.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/products.prisma` | `backend/prisma/models/catalog/products.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/purchase_lines.prisma` | `backend/prisma/models/procurement/purchase_lines.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/purchase_orders.prisma` | `backend/prisma/models/procurement/purchase_orders.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/recipes.prisma` | `backend/prisma/models/inventory/recipes.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/registers.prisma` | `backend/prisma/models/cash-register/registers.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/reservations.prisma` | `backend/prisma/models/tables/reservations.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/resource_slugs.prisma` | `backend/prisma/models/shared/resource_slugs.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/roles.prisma` | `backend/prisma/models/identity/roles.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/scheduled_orders.prisma` | `backend/prisma/models/orders/scheduled_orders.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/staff_invitations.prisma` | `backend/prisma/models/identity/staff_invitations.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/staff_password_resets.prisma` | `backend/prisma/models/identity/staff_password_resets.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/staff_sessions.prisma` | `backend/prisma/models/identity/staff_sessions.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/station_memberships.prisma` | `backend/prisma/models/kitchen/station_memberships.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/stations.prisma` | `backend/prisma/models/kitchen/stations.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/stock_items.prisma` | `backend/prisma/models/inventory/stock_items.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/stock_movements.prisma` | `backend/prisma/models/inventory/stock_movements.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/stock_transfers.prisma` | `backend/prisma/models/inventory/stock_transfers.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/suppliers.prisma` | `backend/prisma/models/procurement/suppliers.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/tickets.prisma` | `backend/prisma/models/kitchen/tickets.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/users.prisma` | `backend/prisma/models/identity/users.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/models/variants.prisma` | `backend/prisma/models/catalog/variants.prisma` | Group the existing model by domain while preserving SQL and migration history |
| `backend/prisma/seed.ts` | `backend/prisma/seeds/seed.ts` | Keep seed entry point and fixtures together |
| `backend/src/config/constants.ts` | `backend/src/modules/payments/payments.constants.ts`<br>`backend/src/modules/audit/audit.constants.ts` | Assign active constants to their owning modules and remove unused application placeholders |
| `backend/src/error/error-handler.ts` | `backend/src/error/error-normalizer.ts`<br>`backend/src/error/not-found.ts` | Separate classification and missing route handling from response writing |
| `backend/src/modules/access-control/auth-policy.ts` | `backend/src/middleware/rate-limit.middleware.ts` | Separate credential throttling from authorization |
| `backend/src/modules/billing/bills/billing.controller.ts` | `backend/src/modules/payments/merchant-config/merchant-config.controller.ts`<br>`backend/src/modules/payments/checkout/checkout.controller.ts`<br>`backend/src/modules/payments/tenders/tenders.controller.ts` | Extract merchant configuration, checkout and tender handlers |
| `backend/src/modules/billing/bills/billing.routes.ts` | `backend/src/modules/payments/merchant-config/merchant-config.routes.ts`<br>`backend/src/modules/payments/checkout/checkout.routes.ts`<br>`backend/src/modules/payments/tenders/tenders.routes.ts` | Keep payment routes under their domain while preserving API URLs |
| `backend/src/modules/billing/bills/billing.schemas.ts` | `backend/src/modules/payments/merchant-config/merchant-config.schemas.ts`<br>`backend/src/modules/payments/tenders/tenders.schemas.ts` | Place validation beside the corresponding payment flow |
| `backend/src/modules/cash-register/cash.controller.ts` | `backend/src/modules/reports/sales/sales-report.controller.ts` | Move cash sales read model into reports |
| `backend/src/modules/cash-register/cash.routes.ts` | `backend/src/modules/reports/sales/sales-report.routes.ts` | Preserve the sales report URL while moving route ownership |
| `backend/src/modules/cash-register/cash.schema.ts` | `backend/src/modules/reports/sales/sales-report.schemas.ts` | Keep report query validation with its endpoint |
| `backend/src/modules/counter/counter.controller.ts` | `backend/src/modules/catalog/catalog.controller.ts`<br>`backend/src/modules/cash-register/register.controller.ts`<br>`backend/src/modules/orders/counter-sales.controller.ts`<br>`backend/src/modules/billing/receipts/receipts.controller.ts`<br>`backend/src/modules/kitchen/prep.controller.ts` | Split Express handlers by owning feature |
| `backend/src/modules/counter/counter.routes.ts` | `backend/src/modules/catalog/catalog.routes.ts`<br>`backend/src/modules/cash-register/register.routes.ts`<br>`backend/src/modules/orders/counter-sales.routes.ts`<br>`backend/src/modules/billing/receipts/receipts.routes.ts`<br>`backend/src/modules/kitchen/prep.routes.ts` | Preserve counter URLs and permissions in domain routers |
| `backend/src/modules/counter/counter.schemas.ts` | `backend/src/shared/validation/pos.schemas.ts`<br>`backend/src/modules/catalog/catalog.schemas.ts`<br>`backend/src/modules/cash-register/register.schemas.ts`<br>`backend/src/modules/orders/sales.schemas.ts`<br>`backend/src/modules/kitchen/prep.schemas.ts` | Share only primitive schemas while keeping business input in each domain |
| `backend/src/modules/device/device-info.ts` | `backend/src/modules/devices/device-info.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/device/device.controller.ts` | `backend/src/modules/devices/device.controller.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/device/device.routes.ts` | `backend/src/modules/devices/device.routes.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/device/device.schema.ts` | `backend/src/modules/devices/device.schema.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/device/device.service.ts` | `backend/src/modules/devices/device.service.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/orders/sales.service.ts` | `backend/src/modules/billing/receipts/receipts.service.ts` | Extract receipt lookup into the billing domain |
| `backend/src/modules/outlets/outlets.controller.ts` | `backend/src/modules/tenants/business.controller.ts`<br>`backend/src/modules/outlets/outlet-provisioning.service.ts` | Separate business branding and reuse outlet setup |
| `backend/src/modules/outlets/outlets.schema.ts` | `backend/src/modules/tenants/business.schemas.ts` | Separate business settings validation from outlets |
| `backend/src/modules/payments/payment.routes.ts` | `backend/src/modules/payments/payments.routes.ts` | Replace the empty router with the mounted payment router |
| `backend/src/modules/procurement/procurement.controller.ts` | `backend/src/modules/suppliers/suppliers.controller.ts`<br>`backend/src/modules/inventory/transfers/transfers.controller.ts` | Give supplier and stock transfer handlers distinct ownership |
| `backend/src/modules/procurement/procurement.routes.ts` | `backend/src/modules/suppliers/suppliers.routes.ts`<br>`backend/src/modules/inventory/transfers/transfers.routes.ts` | Move handlers without changing purchase and transfer URLs |
| `backend/src/modules/procurement/procurement.schema.ts` | `backend/src/modules/suppliers/suppliers.schemas.ts`<br>`backend/src/modules/inventory/transfers/transfers.schemas.ts` | Split supplier and transfer validation into their modules |
| `backend/src/modules/reports/dashboard.controller.ts` | `backend/src/modules/reports/dashboards/dashboard.controller.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/reports/dashboard.routes.ts` | `backend/src/modules/reports/dashboards/dashboard.routes.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/reports/outlet-summary.controller.ts` | `backend/src/modules/reports/outlet-summary/outlet-summary.controller.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/reports/outlet-summary.routes.ts` | `backend/src/modules/reports/outlet-summary/outlet-summary.routes.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/reports/outlet-summary.schema.ts` | `backend/src/modules/reports/outlet-summary/outlet-summary.schema.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/reports/outlet-summary.service.ts` | `backend/src/modules/reports/outlet-summary/outlet-summary.service.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/settlements/settlements.controller.ts` | `backend/src/modules/payments/settlements/settlements.controller.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/settlements/settlements.routes.ts` | `backend/src/modules/payments/settlements/settlements.routes.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/settlements/settlements.schema.ts` | `backend/src/modules/payments/settlements/settlements.schema.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/tenant/business.routes.ts` | `backend/src/modules/tenants/business.routes.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/modules/tenant/tenant.service.ts` | `backend/src/modules/tenants/tenant.service.ts` | Assign the file to the domain that owns its behavior |
| `backend/src/routes/routes.ts` | `backend/src/routes/v1.routes.ts` | Assign the file to the domain that owns its behavior |
| `backend/test/audit.integration.test.ts` | `backend/test/integration/audit.integration.test.ts` | Group tests by the resources they exercise |
| `backend/test/auth.integration.test.ts` | `backend/test/integration/auth.integration.test.ts` | Group tests by the resources they exercise |
| `backend/test/counter.integration.test.ts` | `backend/test/integration/counter.integration.test.ts` | Group tests by the resources they exercise |
| `backend/test/payment-security.test.ts` | `backend/test/unit/payment-security.test.ts` | Group tests by the resources they exercise |
| `backend/test/tenant.integration.test.ts` | `backend/test/integration/tenant.integration.test.ts` | Group tests by the resources they exercise |
| `docs/api.md` | `docs/api/README.md` | Place the documented topic or contract under its owning section |
| `docs/architecture.md` | `docs/architecture/system-architecture.md` | Place the documented topic or contract under its owning section |
| `docs/database.md` | `docs/database/schema.md` | Place the documented topic or contract under its owning section |
| `docs/frontend-design.md` | `docs/frontend/feature-architecture.md` | Place the documented topic or contract under its owning section |
| `docs/merchant-payments.md` | `docs/payments/architecture.md` | Place the documented topic or contract under its owning section |
| `docs/mobile-architecture.md` | `docs/mobile/feature-architecture.md` | Place the documented topic or contract under its owning section |
| `docs/module-boundaries.md` | `docs/architecture/module-boundaries.md` | Place the documented topic or contract under its owning section |
| `docs/openapi.json` | `docs/api/openapi.json` | Place the documented topic or contract under its owning section |
| `docs/refactor-and-validation.md` | `docs/refactoring/migration-plan.md` | Place the documented topic or contract under its owning section |
| `docs/scalability.md` | `docs/architecture/scalability.md` | Place the documented topic or contract under its owning section |
| `docs/validation-results.json` | `docs/refactoring/validation-results.json` | Place the documented topic or contract under its owning section |
| `frontend/src/api/api.ts` | `frontend/src/lib/api.ts` | Assign the file to the domain that owns its behavior |
| `frontend/src/api/query-client.ts` | `frontend/src/lib/query-client.ts` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/billing/bill-plan.tsx` | `frontend/src/features/billing/components/bill-plan.tsx` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/billing/billing-page.tsx` | `frontend/src/features/billing/pages/billing-page.tsx` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/billing/billing.services.ts` | `frontend/src/features/billing/api/billing.api.ts` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/billing/billing.services.ts` | `frontend/src/features/payments/api/payments.api.ts` | Move customer checkout into the payments API service |
| `frontend/src/features/billing/customer-checkout-page.tsx` | `frontend/src/features/payments/pages/customer-checkout-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/billing/fiscal-page.tsx` | `frontend/src/features/billing/pages/fiscal-page.tsx` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/billing/fiscal-preview.tsx` | `frontend/src/features/billing/components/fiscal-preview.tsx` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/billing/fiscal.services.ts` | `frontend/src/features/billing/api/fiscal.api.ts` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/billing/gateway-checkout-dialog.tsx` | `frontend/src/features/payments/components/checkout/gateway-checkout-dialog.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/billing/gateways-panel.tsx` | `frontend/src/features/payments/components/gateways/gateways-panel.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/billing/refund-dialog.tsx` | `frontend/src/features/payments/components/refund-dialog.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/billing/settlements-page.tsx` | `frontend/src/features/payments/pages/settlements-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/counter/counter-api.ts` | `frontend/src/features/pos/hooks/use-counter.ts` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/counter/counter-page.tsx` | `frontend/src/features/pos/pages/counter-page.tsx` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/counter/counter.services.ts` | `frontend/src/features/pos/api/counter.api.ts` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/counter/drawer-control.tsx` | `frontend/src/features/cash-register/components/drawer-control.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/counter/menu-page.tsx` | `frontend/src/features/catalog/pages/menu-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/counter/prep-page.tsx` | `frontend/src/features/kitchen/pages/prep-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/counter/receipt-dialog.tsx` | `frontend/src/features/billing/components/receipt-dialog.tsx` | Group the React screen, UI component or HTTP service with its feature |
| `frontend/src/features/dashboards/pages/platform-admin-dashboard.tsx` | `frontend/src/features/platform/pages/platform-admin-dashboard.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/daybook-page.tsx` | `frontend/src/features/cash-register/pages/daybook-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/equipment-page.tsx` | `frontend/src/features/equipment/pages/equipment-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/expo-page.tsx` | `frontend/src/features/kitchen/pages/expo-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/finance-page.tsx` | `frontend/src/features/reports/pages/finance-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/floor-page.tsx` | `frontend/src/features/tables/pages/floor-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/fulfillment-page.tsx` | `frontend/src/features/orders/pages/fulfillment-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/guest-floor.tsx` | `frontend/src/features/guest-ordering/components/guest-floor.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/guest-page.tsx` | `frontend/src/features/guest-ordering/pages/guest-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/held-orders.tsx` | `frontend/src/features/orders/components/held-orders.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/inventory-page.tsx` | `frontend/src/features/inventory/pages/inventory-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/operation-dialog.tsx` | `frontend/src/components/dialogs/operation-dialog.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/operations.services.ts` | `frontend/src/features/reports/api/reports.api.ts`<br>`frontend/src/features/reports/api/sales.api.ts`<br>`frontend/src/features/billing/api/receipts.api.ts`<br>`frontend/src/features/guest-ordering/api/guest.api.ts`<br>`frontend/src/features/devices/api/devices.api.ts` | Replace the mixed API service with feature-level HTTP calls |
| `frontend/src/features/operations/outlet-summary-page.tsx` | `frontend/src/features/reports/pages/outlet-summary-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/procurement-page.tsx` | `frontend/src/features/procurement/pages/procurement-page.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/features/operations/records-table.tsx` | `frontend/src/components/data-table/records-table.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/providers/root-providers.tsx` | `frontend/src/app/providers/root-providers.tsx` | Assign the file to the domain that owns its behavior |
| `frontend/src/providers/theme-provider.tsx` | `frontend/src/app/providers/theme-provider.tsx` | Assign the file to the domain that owns its behavior |

## Follow-up backend, React, and Flutter phase

| Previous path | Current path or extracted responsibility |
| --- | --- |
| `app/lib/core/api/cafe_api.dart` | `app/lib/features/{auth,staff,audit,outlets,reports}/data` |
| `app/lib/core/models/access_role.dart` | `app/lib/features/staff/data/models/access_role.dart` |
| `app/lib/core/models/audit_log.dart` | `app/lib/features/audit/data/models/audit_log.dart` |
| `app/lib/core/models/outlet.dart` | `app/lib/features/outlets/data/models/outlet.dart` |
| `app/lib/core/models/staff_membership.dart` | `app/lib/features/staff/data/models/staff_membership.dart` |
| `app/lib/core/models/staff_session.dart` | `app/lib/features/auth/data/models/staff_session.dart` |
| `app/lib/features/account/account_page.dart` | `app/lib/features/account/presentation/account_page.dart` |
| `app/lib/features/auth/credential_page.dart` | `app/lib/features/auth/presentation/credential_page.dart` |
| `app/lib/features/auth/sign_in_page.dart` | `app/lib/features/auth/presentation/sign_in_page.dart` |
| `app/lib/features/billing/mobile_billing_page.dart` | `app/lib/features/billing/presentation/mobile_billing_page.dart` |
| `app/lib/features/billing/mobile_fiscal_page.dart` | `app/lib/features/billing/presentation/mobile_fiscal_page.dart` |
| `app/lib/features/billing/mobile_fiscal_preview.dart` | `app/lib/features/billing/presentation/mobile_fiscal_preview.dart` |
| `app/lib/features/billing/services/fiscal_service.dart` | `app/lib/features/billing/data/fiscal_service.dart` |
| `app/lib/features/billing/thermal_receipt.dart` | `app/lib/features/billing/presentation/widgets/thermal_receipt.dart` |
| `app/lib/features/cash_register/mobile_daybook_page.dart` | `app/lib/features/cash_register/presentation/mobile_daybook_page.dart` |
| `app/lib/features/catalog/mobile_menu_page.dart` | `app/lib/features/catalog/presentation/mobile_menu_page.dart` |
| `app/lib/features/connection/connection_page.dart` | `app/lib/features/connection/presentation/connection_page.dart` |
| `app/lib/features/equipment/mobile_equipment_page.dart` | `app/lib/features/equipment/presentation/mobile_equipment_page.dart` |
| `app/lib/features/inventory/mobile_inventory_page.dart` | `app/lib/features/inventory/presentation/mobile_inventory_page.dart` |
| `app/lib/features/inventory/mobile_transfers_page.dart` | `app/lib/features/inventory/presentation/mobile_transfers_page.dart` |
| `app/lib/features/kitchen/mobile_handoff_page.dart` | `app/lib/features/kitchen/presentation/mobile_handoff_page.dart` |
| `app/lib/features/kitchen/prep_page.dart` | `app/lib/features/kitchen/presentation/prep_page.dart` |
| `app/lib/features/orders/mobile_fulfillment_page.dart` | `app/lib/features/orders/presentation/mobile_fulfillment_page.dart` |
| `app/lib/features/payments/mobile_gateways_page.dart` | `app/lib/features/payments/presentation/mobile_gateways_page.dart` |
| `app/lib/features/payments/mobile_khalti_checkout.dart` | `app/lib/features/payments/presentation/widgets/mobile_khalti_checkout.dart` |
| `app/lib/features/payments/mobile_payment_qr.dart` | `app/lib/features/payments/presentation/widgets/mobile_payment_qr.dart` |
| `app/lib/features/payments/mobile_settlements_page.dart` | `app/lib/features/payments/presentation/mobile_settlements_page.dart` |
| `app/lib/features/payments/services/payment_checkout_service.dart` | `app/lib/features/payments/data/payment_checkout_service.dart` |
| `app/lib/features/pos/counter_page.dart` | `app/lib/features/pos/presentation/counter_page.dart` |
| `app/lib/features/procurement/mobile_purchasing_page.dart` | `app/lib/features/procurement/presentation/mobile_purchasing_page.dart` |
| `app/lib/features/reports/mobile_sales_pages.dart` | `app/lib/features/reports/presentation/mobile_sales_pages.dart` |
| `app/lib/features/staff/role_editor.dart` | `app/lib/features/staff/presentation/widgets/role_editor.dart` |
| `app/lib/features/staff/staff_page.dart` | `app/lib/features/staff/presentation/staff_page.dart` |
| `app/lib/features/tables/mobile_floor_page.dart` | `app/lib/features/tables/presentation/mobile_floor_page.dart` |
| `app/lib/features/workspace/audit_page.dart` | `app/lib/features/audit/presentation/audit_page.dart` |
| `app/lib/features/workspace/ops_screen.dart` | `app/lib/features/workspace/presentation/ops_screen.dart` |
| `app/lib/features/workspace/outlet_modules.dart` | `app/lib/features/workspace/navigation/outlet_modules.dart` |
| `app/lib/features/workspace/outlet_page.dart` | `app/lib/features/outlets/presentation/outlet_page.dart` |
| `app/lib/features/workspace/outlets_page.dart` | `app/lib/features/outlets/presentation/outlets_page.dart` |
| `app/lib/features/workspace/platform_page.dart` | `app/lib/features/platform/presentation/platform_page.dart` |
| `app/lib/features/workspace/shift_summary.dart` | `app/lib/features/reports/presentation/shift_summary.dart` |
| `app/lib/features/workspace/workspace_page.dart` | `app/lib/features/workspace/presentation/workspace_page.dart` |
| `backend/src/modules/auth/auth-data.ts` | `backend/src/{shared,infrastructure/database,modules/auth}` |
| `backend/src/modules/cash-register/cash.controller.ts` | `backend/src/modules/{billing/receipts,payments/tenders,cash-register}` |
| `backend/src/modules/reports/dashboards/dashboard.controller.ts` | `backend/src/modules/reports/dashboards/{dashboard.service.ts,dashboard.repository.ts}` |
| `backend/src/modules/staff/staff.controller.ts` | `backend/src/modules/access-control/roles.controller.ts` |
| `backend/src/modules/staff/staff.routes.ts` | `backend/src/modules/access-control/roles.routes.ts` |
| `frontend/src/features/audit/audit-page.tsx` | `frontend/src/features/audit/pages/audit-page.tsx` |
| `frontend/src/features/audit/audit-query.ts` | `frontend/src/features/audit/hooks/use-audit.ts` |
| `frontend/src/features/audit/audit.services.ts` | `frontend/src/features/audit/api/audit.api.ts` |
| `frontend/src/features/auth/auth.services.ts` | `frontend/src/features/auth/api/auth.api.ts` |
| `frontend/src/features/auth/portal-header.tsx` | `frontend/src/features/auth/components/portal-header.tsx` |
| `frontend/src/features/auth/session.ts` | `frontend/src/features/auth/hooks/use-session.ts` |
| `frontend/src/features/auth/sign-in.tsx` | `frontend/src/features/auth/pages/sign-in.tsx` |
| `frontend/src/features/auth/sign-out-action.tsx` | `frontend/src/features/auth/components/sign-out-action.tsx` |
| `frontend/src/features/billing/api/billing.services.ts` | `frontend/src/features/billing/api/billing.api.ts` |
| `frontend/src/features/billing/api/fiscal.services.ts` | `frontend/src/features/billing/api/fiscal.api.ts` |
| `frontend/src/features/billing/billing-types.ts` | `frontend/src/features/billing/types/billing.types.ts` |
| `frontend/src/features/dashboards/dashboard-query.ts` | `frontend/src/features/{dashboards/hooks/use-dashboard.ts,platform/hooks/use-platform.ts}` |
| `frontend/src/features/dashboards/dashboards-page.tsx` | `frontend/src/features/dashboards/pages/dashboards-page.tsx` |
| `frontend/src/features/dashboards/dashboards.services.ts` | `frontend/src/features/dashboards/api/dashboard.api.ts` |
| `frontend/src/features/dashboards/owner-charts.tsx` | `frontend/src/features/dashboards/components/owner-charts.tsx` |
| `frontend/src/features/dashboards/pages/cashier-pos-page.tsx` | `frontend/src/features/pos/pages/cashier-pos-page.tsx` |
| `frontend/src/features/dashboards/pages/kitchen-display-page.tsx` | `frontend/src/features/kitchen/pages/kitchen-display-page.tsx` |
| `frontend/src/features/dashboards/pages/unauthorized-page.tsx` | `frontend/src/features/auth/pages/unauthorized-page.tsx` |
| `frontend/src/features/dashboards/pages/waiter-dashboard-page.tsx` | `frontend/src/features/tables/pages/waiter-dashboard-page.tsx` |
| `frontend/src/features/outlets/outlet-management.tsx` | `frontend/src/features/outlets/components/outlet-management.tsx` |
| `frontend/src/features/outlets/outlet-table.tsx` | `frontend/src/features/outlets/components/outlet-table.tsx` |
| `frontend/src/features/outlets/outlets-query.ts` | `frontend/src/features/{outlets/hooks/use-outlets.ts,tenants/hooks/use-business.ts}` |
| `frontend/src/features/outlets/outlets.services.ts` | `frontend/src/features/outlets/api/outlets.api.ts` |
| `frontend/src/features/pos/api/counter.services.ts` | `frontend/src/features/pos/api/counter.api.ts` |
| `frontend/src/features/pos/hooks/counter-api.ts` | `frontend/src/features/{pos/hooks/use-counter.ts,billing/types,catalog/types,kitchen/types,cash-register/types,orders/types}` |
| `frontend/src/features/staff/redeem-staff.tsx` | `frontend/src/features/staff/pages/redeem-staff.tsx` |
| `frontend/src/features/staff/staff-page.tsx` | `frontend/src/features/staff/pages/staff-page.tsx` |
| `frontend/src/features/staff/staff.services.ts` | `frontend/src/features/staff/api/staff.api.ts` |
| `frontend/src/features/system/readiness.ts` | `frontend/src/features/system/hooks/use-service-readiness.ts` |
| `frontend/src/features/system/system.services.ts` | `frontend/src/features/system/api/system.api.ts` |
| `frontend/src/shared/theme-toggle.tsx` | `frontend/src/components/common/theme-toggle.tsx` |
| `frontend/src/stores/auth.store.ts` | `frontend/src/features/auth/state/auth.store.ts` |
| `frontend/src/stores/pos.store.ts` | `frontend/src/features/pos/state/pos.store.ts` |
