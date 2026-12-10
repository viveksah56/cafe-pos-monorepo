# Tenant lifecycle and commercial SaaS

| Capability | Status and evidence |
| --- | --- |
| Signup, owner, outlet and defaults | COMPLETE_VERIFIED in backend/src/modules/tenants/tenant.service.ts and tenancy suite. |
| Additional outlets, staff onboarding and merchant settings | COMPLETE_VERIFIED for scoped API paths in outlets, staff and merchant-config modules and auth/tenancy tests. |
| Platform directory and manual tenant suspension/reactivation | IMPLEMENTED_UNTESTED for actual platform status mutations. platform/platform.service.ts implements the flow. Auth tests cover platform role assignment restrictions, and audit tests cover general tenant audit access. Gross volume measures restaurant receipts. |
| Plans, trial, monthly/yearly billing, cancellation, renewals, grace, upgrades/downgrades | MISSING. No subscription data model, domain routes, provider workflow or user UI. |
| Entitlements, outlet and staff limits, SaaS revenue and platform invoices | MISSING. Roles and manual tenant status do not represent a plan or paid entitlement. |
| Subscription billing history and support/repair workflow | MISSING. No platform invoice or retry worker. |

A direct-registration cash pilot can run without plan enforcement. Commercial SaaS requires explicit policy and a separate platform billing domain. Restaurant payments must remain independent of platform collections.
