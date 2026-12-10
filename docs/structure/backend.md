# Backend file tree

```text
backend/
├── prisma/
│   ├── migrations/
│   │   ├── 20261123000100_foundation/
│   │   │   └── migration.sql
│   │   ├── 20261124000100_auth/
│   │   │   └── migration.sql
│   │   ├── 20261124000200_counter_versions/
│   │   │   └── migration.sql
│   │   ├── 20261124000300_local_operations/
│   │   │   └── migration.sql
│   │   ├── 20261124000400_guest_ordering/
│   │   │   └── migration.sql
│   │   ├── 20261124000500_procurement/
│   │   │   └── migration.sql
│   │   ├── 20261124000600_billing/
│   │   │   └── migration.sql
│   │   ├── 20261124000700_fiscal/
│   │   │   └── migration.sql
│   │   ├── 20261126000100_settlements/
│   │   │   └── migration.sql
│   │   ├── 20261126000200_partial_receiving/
│   │   │   └── migration.sql
│   │   ├── 20261126000300_scheduled_orders/
│   │   │   └── migration.sql
│   │   ├── 20261127000100_tenant_onboarding_and_settings/
│   │   │   └── migration.sql
│   │   ├── 20261127000200_audit_logs/
│   │   │   └── migration.sql
│   │   ├── 20261127000300_payment_gateways/
│   │   │   └── migration.sql
│   │   ├── 20261128000100_gateway_checkout_state/
│   │   │   └── migration.sql
│   │   ├── 20261129000100_payment_checkout_expiry/
│   │   │   └── migration.sql
│   │   └── migration_lock.toml
│   ├── models/
│   │   ├── audit/
│   │   │   └── audit_logs.prisma
│   │   ├── billing/
│   │   │   ├── bill_items.prisma
│   │   │   ├── bills.prisma
│   │   │   ├── fiscal_documents.prisma
│   │   │   └── invoices.prisma
│   │   ├── cash-register/
│   │   │   ├── drawer_movements.prisma
│   │   │   ├── drawers.prisma
│   │   │   └── registers.prisma
│   │   ├── catalog/
│   │   │   ├── modifiers.prisma
│   │   │   ├── products.prisma
│   │   │   └── variants.prisma
│   │   ├── devices/
│   │   │   └── devices.prisma
│   │   ├── guest-ordering/
│   │   │   └── guest_orders.prisma
│   │   ├── identity/
│   │   │   ├── roles.prisma
│   │   │   ├── staff_invitations.prisma
│   │   │   ├── staff_password_resets.prisma
│   │   │   ├── staff_sessions.prisma
│   │   │   └── users.prisma
│   │   ├── inventory/
│   │   │   ├── recipes.prisma
│   │   │   ├── stock_items.prisma
│   │   │   ├── stock_movements.prisma
│   │   │   └── stock_transfers.prisma
│   │   ├── kitchen/
│   │   │   ├── station_memberships.prisma
│   │   │   ├── stations.prisma
│   │   │   └── tickets.prisma
│   │   ├── orders/
│   │   │   ├── held_orders.prisma
│   │   │   ├── order_lines.prisma
│   │   │   ├── orders.prisma
│   │   │   └── scheduled_orders.prisma
│   │   ├── payments/
│   │   │   ├── billing_refunds.prisma
│   │   │   ├── billing_settlements.prisma
│   │   │   ├── billing_tenders.prisma
│   │   │   └── outlet_payment_gateways.prisma
│   │   ├── procurement/
│   │   │   ├── purchase_lines.prisma
│   │   │   ├── purchase_orders.prisma
│   │   │   └── suppliers.prisma
│   │   ├── shared/
│   │   │   ├── command_results.prisma
│   │   │   └── resource_slugs.prisma
│   │   ├── tables/
│   │   │   ├── dining_tables.prisma
│   │   │   └── reservations.prisma
│   │   └── tenancy/
│   │       ├── businesses.prisma
│   │       ├── outlet_memberships.prisma
│   │       ├── outlet_sequences.prisma
│   │       └── outlets.prisma
│   ├── seeds/
│   │   ├── counter-fixtures.ts
│   │   └── seed.ts
│   └── schema.prisma
├── scripts/
│   ├── compose-database.mjs
│   └── test-postgres.mjs
├── src/
│   ├── config/
│   │   └── env.ts
│   ├── error/
│   │   ├── app.error.ts
│   │   ├── error-handler.ts
│   │   ├── error-normalizer.ts
│   │   ├── error.codes.ts
│   │   ├── error.types.ts
│   │   ├── index.ts
│   │   ├── not-found.ts
│   │   ├── prisma.error.ts
│   │   └── validation.error.ts
│   ├── infrastructure/
│   │   ├── database/
│   │   │   ├── client.ts
│   │   │   ├── idempotent-command.ts
│   │   │   └── transactions.ts
│   │   └── logger/
│   │       └── logger.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── rate-limit.middleware.ts
│   │   ├── request-context.middleware.ts
│   │   └── validation.middleware.ts
│   ├── modules/
│   │   ├── access-control/
│   │   │   ├── auth-policy.ts
│   │   │   ├── role-presets.service.ts
│   │   │   ├── roles.controller.ts
│   │   │   ├── roles.repository.ts
│   │   │   ├── roles.routes.ts
│   │   │   ├── roles.schemas.ts
│   │   │   ├── roles.service.ts
│   │   │   └── roles.ts
│   │   ├── audit/
│   │   │   ├── audit.constants.ts
│   │   │   ├── audit.controller.ts
│   │   │   ├── audit.routes.ts
│   │   │   ├── audit.schema.ts
│   │   │   └── audit.service.ts
│   │   ├── auth/
│   │   │   ├── auth-input.ts
│   │   │   ├── auth.constants.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.schema.ts
│   │   │   ├── password.ts
│   │   │   └── session.service.ts
│   │   ├── billing/
│   │   │   ├── bills/
│   │   │   │   ├── billing.controller.ts
│   │   │   │   ├── billing.repository.ts
│   │   │   │   ├── billing.routes.ts
│   │   │   │   ├── billing.schemas.ts
│   │   │   │   ├── bills.service.ts
│   │   │   │   └── counter-billing.service.ts
│   │   │   ├── fiscal/
│   │   │   │   ├── fiscal-pdf.service.ts
│   │   │   │   ├── fiscal-preview.service.ts
│   │   │   │   ├── fiscal-submission.service.ts
│   │   │   │   ├── fiscal.controller.ts
│   │   │   │   ├── fiscal.repository.ts
│   │   │   │   ├── fiscal.routes.ts
│   │   │   │   └── fiscal.service.ts
│   │   │   ├── receipts/
│   │   │   │   ├── cash-refunds.service.ts
│   │   │   │   ├── receipts.controller.ts
│   │   │   │   ├── receipts.repository.ts
│   │   │   │   ├── receipts.routes.ts
│   │   │   │   └── receipts.service.ts
│   │   │   └── taxes/
│   │   │       ├── tax-calculator.ts
│   │   │       └── tax-policy.ts
│   │   ├── cash-register/
│   │   │   ├── cash.controller.ts
│   │   │   ├── cash.repository.ts
│   │   │   ├── cash.routes.ts
│   │   │   ├── cash.schema.ts
│   │   │   ├── drawer-movements.service.ts
│   │   │   ├── drawer.service.ts
│   │   │   ├── register.controller.ts
│   │   │   ├── register.routes.ts
│   │   │   └── register.schemas.ts
│   │   ├── catalog/
│   │   │   ├── catalog.constants.ts
│   │   │   ├── catalog.controller.ts
│   │   │   ├── catalog.repository.ts
│   │   │   ├── catalog.routes.ts
│   │   │   ├── catalog.schemas.ts
│   │   │   └── catalog.service.ts
│   │   ├── devices/
│   │   │   ├── device-info.ts
│   │   │   ├── device.controller.ts
│   │   │   ├── device.routes.ts
│   │   │   ├── device.schema.ts
│   │   │   └── device.service.ts
│   │   ├── equipment/
│   │   │   ├── equipment.controller.ts
│   │   │   ├── equipment.routes.ts
│   │   │   ├── equipment.schema.ts
│   │   │   └── equipment.service.ts
│   │   ├── guest-ordering/
│   │   │   ├── guest-public.service.ts
│   │   │   ├── guest.controller.ts
│   │   │   ├── guest.repository.ts
│   │   │   ├── guest.routes.ts
│   │   │   ├── guest.schema.ts
│   │   │   └── guest.service.ts
│   │   ├── health/
│   │   │   ├── health.controller.ts
│   │   │   └── health.routes.ts
│   │   ├── inventory/
│   │   │   ├── transfers/
│   │   │   │   ├── transfers.controller.ts
│   │   │   │   ├── transfers.repository.ts
│   │   │   │   ├── transfers.routes.ts
│   │   │   │   ├── transfers.schemas.ts
│   │   │   │   └── transfers.service.ts
│   │   │   ├── stock-commands.service.ts
│   │   │   ├── stock.controller.ts
│   │   │   ├── stock.repository.ts
│   │   │   ├── stock.routes.ts
│   │   │   ├── stock.schema.ts
│   │   │   └── stock.service.ts
│   │   ├── kitchen/
│   │   │   ├── expo/
│   │   │   │   ├── expo.controller.ts
│   │   │   │   ├── expo.routes.ts
│   │   │   │   ├── expo.schema.ts
│   │   │   │   └── expo.service.ts
│   │   │   ├── prep.controller.ts
│   │   │   ├── prep.routes.ts
│   │   │   ├── prep.schemas.ts
│   │   │   └── prep.service.ts
│   │   ├── orders/
│   │   │   ├── holds/
│   │   │   │   ├── holds.controller.ts
│   │   │   │   ├── holds.routes.ts
│   │   │   │   ├── holds.schema.ts
│   │   │   │   └── holds.service.ts
│   │   │   ├── scheduled/
│   │   │   │   ├── scheduled.controller.ts
│   │   │   │   ├── scheduled.repository.ts
│   │   │   │   ├── scheduled.routes.ts
│   │   │   │   ├── scheduled.schema.ts
│   │   │   │   └── scheduled.service.ts
│   │   │   ├── counter-sales.controller.ts
│   │   │   ├── counter-sales.routes.ts
│   │   │   ├── orders.constants.ts
│   │   │   ├── sales.schemas.ts
│   │   │   └── sales.service.ts
│   │   ├── outlets/
│   │   │   ├── outlet-context.repository.ts
│   │   │   ├── outlet-policy.ts
│   │   │   ├── outlet-provisioning.service.ts
│   │   │   ├── outlets.controller.ts
│   │   │   ├── outlets.repository.ts
│   │   │   ├── outlets.routes.ts
│   │   │   ├── outlets.schema.ts
│   │   │   └── outlets.service.ts
│   │   ├── payments/
│   │   │   ├── checkout/
│   │   │   │   ├── checkout-link.ts
│   │   │   │   ├── checkout.controller.ts
│   │   │   │   ├── checkout.routes.ts
│   │   │   │   └── checkout.service.ts
│   │   │   ├── credentials/
│   │   │   │   ├── credential.crypto.ts
│   │   │   │   └── migrate-legacy.ts
│   │   │   ├── gateways/
│   │   │   │   ├── esewa/
│   │   │   │   │   └── esewa.adapter.ts
│   │   │   │   ├── khalti/
│   │   │   │   │   └── khalti.adapter.ts
│   │   │   │   ├── gateway.registry.ts
│   │   │   │   └── gateway.types.ts
│   │   │   ├── merchant-config/
│   │   │   │   ├── merchant-config.controller.ts
│   │   │   │   ├── merchant-config.routes.ts
│   │   │   │   ├── merchant-config.schemas.ts
│   │   │   │   └── merchant-config.service.ts
│   │   │   ├── settlements/
│   │   │   │   ├── settlement-scope.ts
│   │   │   │   ├── settlements.controller.ts
│   │   │   │   ├── settlements.repository.ts
│   │   │   │   ├── settlements.routes.ts
│   │   │   │   ├── settlements.schema.ts
│   │   │   │   └── settlements.service.ts
│   │   │   ├── tenders/
│   │   │   │   ├── floor-cash.controller.ts
│   │   │   │   ├── floor-cash.service.ts
│   │   │   │   ├── tenders.controller.ts
│   │   │   │   ├── tenders.repository.ts
│   │   │   │   ├── tenders.routes.ts
│   │   │   │   ├── tenders.schemas.ts
│   │   │   │   ├── tenders.service.ts
│   │   │   │   └── verification.service.ts
│   │   │   ├── payment.errors.ts
│   │   │   ├── payments.constants.ts
│   │   │   └── payments.routes.ts
│   │   ├── platform/
│   │   │   ├── platform.controller.ts
│   │   │   ├── platform.repository.ts
│   │   │   ├── platform.routes.ts
│   │   │   └── platform.service.ts
│   │   ├── procurement/
│   │   │   ├── procurement.controller.ts
│   │   │   ├── procurement.repository.ts
│   │   │   ├── procurement.routes.ts
│   │   │   ├── procurement.schema.ts
│   │   │   └── procurement.service.ts
│   │   ├── reports/
│   │   │   ├── dashboards/
│   │   │   │   ├── dashboard.controller.ts
│   │   │   │   ├── dashboard.repository.ts
│   │   │   │   ├── dashboard.routes.ts
│   │   │   │   └── dashboard.service.ts
│   │   │   ├── outlet-summary/
│   │   │   │   ├── outlet-summary.controller.ts
│   │   │   │   ├── outlet-summary.routes.ts
│   │   │   │   ├── outlet-summary.schema.ts
│   │   │   │   └── outlet-summary.service.ts
│   │   │   └── sales/
│   │   │       ├── sales-report.controller.ts
│   │   │       ├── sales-report.repository.ts
│   │   │       ├── sales-report.routes.ts
│   │   │       └── sales-report.schemas.ts
│   │   ├── staff/
│   │   │   ├── staff.controller.ts
│   │   │   ├── staff.routes.ts
│   │   │   ├── staff.schema.ts
│   │   │   └── staff.service.ts
│   │   ├── suppliers/
│   │   │   ├── suppliers.controller.ts
│   │   │   ├── suppliers.repository.ts
│   │   │   ├── suppliers.routes.ts
│   │   │   ├── suppliers.schemas.ts
│   │   │   └── suppliers.service.ts
│   │   ├── tables/
│   │   │   ├── floor.controller.ts
│   │   │   ├── floor.repository.ts
│   │   │   ├── floor.routes.ts
│   │   │   ├── floor.schema.ts
│   │   │   ├── floor.service.ts
│   │   │   └── reservations.service.ts
│   │   └── tenants/
│   │       ├── business.controller.ts
│   │       ├── business.repository.ts
│   │       ├── business.routes.ts
│   │       ├── business.schemas.ts
│   │       ├── business.service.ts
│   │       └── tenant.service.ts
│   ├── routes/
│   │   └── v1.routes.ts
│   ├── shared/
│   │   ├── date/
│   │   │   └── business-date.ts
│   │   ├── http/
│   │   │   ├── api-response.ts
│   │   │   ├── api-response.types.ts
│   │   │   ├── index.ts
│   │   │   ├── pagination.ts
│   │   │   ├── pagination.types.ts
│   │   │   └── response.codes.ts
│   │   ├── money/
│   │   │   ├── arithmetic.ts
│   │   │   └── currency.ts
│   │   ├── resources/
│   │   │   └── slug.ts
│   │   ├── security/
│   │   │   └── tokens.ts
│   │   ├── types/
│   │   │   └── express.d.ts
│   │   └── validation/
│   │       ├── input.ts
│   │       └── pos.schemas.ts
│   ├── app.ts
│   └── server.ts
├── test/
│   ├── integration/
│   │   ├── audit.integration.test.ts
│   │   ├── auth.integration.test.ts
│   │   ├── counter.integration.test.ts
│   │   └── tenant.integration.test.ts
│   ├── unit/
│   │   ├── api-response.test.ts
│   │   ├── http-errors.test.ts
│   │   ├── pagination.test.ts
│   │   ├── payment-security.test.ts
│   │   └── tax-calculator.test.ts
│   └── response-fixture.ts
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── package-lock.json
├── package.json
├── prisma.config.ts
├── README.md
├── tsconfig.build.json
└── tsconfig.json
```
