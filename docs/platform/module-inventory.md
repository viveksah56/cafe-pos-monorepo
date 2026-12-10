# Cafe POS — PLATFORM-001 Module Inventory

| Domain | Status | Implementation |
|---|---|---|
| Platform Dashboard & SaaS MRR/ARR | Implemented | `platform.dashboard.ts`, `platform-admin-dashboard.tsx` |
| Business Directory & Tabbed Detail | Implemented | `platform.admin.service.ts`, `platform-businesses-page.tsx` |
| Outlets, Users (Suspend/Reactivate) & Devices (Revoke) | Implemented | `platform.admin.service.ts`, `platform-directory-page.tsx` |
| Dynamic Plans, Versioning, Features & Custom Plans | Implemented (SAAS-003) | `plans.service.ts`, `custom-plans.service.ts`, `subscription-admin-page.tsx` |
| Platform Finance, Invoices, Payments & Coupons | Implemented | `subscription_coupons.prisma`, `platform-finance-page.tsx` |
| Payment & Fiscal Integrations Overview | Implemented (Sandbox-qualified Khalti/eSewa; Fonepay/NEPALPAY & IRD live remain externally gated) | `platform-integrations-page.tsx` |
| Support Tickets & Announcements | Implemented | `support_tickets.prisma`, `announcements`, `platform-support-page.tsx` |
| Security, Administrators & Audit Logs | Implemented | `platform-security-page.tsx`, `audit/` (SEC-003) |
| System Health & Telemetry | Implemented | `platform-operations-page.tsx` |
| Platform Settings & Feature Flags | Implemented | `platform_settings`, `platform_feature_flags`, `platform-settings-page.tsx` |
