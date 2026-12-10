# Cafe POS — Centralized Feature & Limit Registry (SAAS-003)

## 1. Feature Registry

Defined in `backend/src/modules/subscriptions/features/features.constants.ts` and persisted in `subscription_feature_definitions`:

- **Core restaurant operations (`core_operations`)**: `pos`, `cash_payments` (mandatory), `table_management`, `kitchen_display`, `guest_ordering`, `multi_outlet`
- **Inventory (`inventory`)**: `inventory`, `advanced_inventory`, `procurement`, `supplier_management`
- **Payments & fiscal (`payments_fiscal`)**: `digital_payments`, `payment_reconciliation` (mandatory), `fiscal_integration` (mandatory)
- **Customer management (`customer_management`)**: `customer_profiles`, `loyalty_programs`, `rewards` (`marketing_only`)
- **Delivery (`delivery`)**: `delivery_management`, `courier_dispatch`, `fleet_management` (`planned`)
- **Business administration (`business_admin`)**: `advanced_reports`, `audit_exports` (mandatory), `custom_branding`, `mobile_access`, `offline_selling`, `priority_support` (`marketing_only`)

## 2. Mandatory Compliance & Recovery Guard

`cash_payments`, `payment_reconciliation`, `fiscal_integration`, and `audit_exports` are marked `isMandatory: true` and are always enabled when a business subscription is operational (`entitlements.service.ts`), preventing commercial plan misconfiguration from disabling statutory IRD fiscalization or financial recovery.

## 3. Resource Limits

- **Backend-enforced (`enforced: true`)**: `max_outlets`, `max_staff`, `max_registers`, `max_devices` (enforced transactionally in `assertQuotaAvailable`).
- **Advisory / planned (`enforced: false`)**: `max_products`, `max_tables`, `max_stations`, `max_couriers` (stored in `subscription_plan_limits` without claiming hard backend caps).
- `null` quota = Unlimited, `0` = Disabled, `> 0` = Finite cap.
