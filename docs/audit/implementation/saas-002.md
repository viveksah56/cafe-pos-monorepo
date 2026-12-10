# SAAS-002 subscription entitlements and quotas

**Status.** P0 · PARTIAL. Managed enforcement passed local tests. Commercial rollout policy and the approved SAAS-001 platform checkout path remain open.

## Changes

| Area | Implementation |
| --- | --- |
| Entitlement policy and API | `backend/src/modules/subscriptions/entitlements` defines the feature registry, effective-time access rules, scoped API reads, and quota decisions. Plan version publication in managed mode validates supported entries. |
| Feature enforcement | The outlet command policy enforces mapped operations inside the authorized transaction. Tender reservation, guest ordering, business branding, and interactive cross-outlet reporting apply their specific checks. Eligibility and recovery use separate code paths. |
| Quotas and audit | Outlet setup, staff invitation and activation, register creation and device enrollment check database usage. `backend/src/infrastructure/database/transactions.ts` handles PostgreSQL adapter serialization conflicts with bounded retries. `auth-policy.ts` audits entitlement denials on authenticated writes. |
| Web | Subscription access banners, capacity and downgrade indicators, scoped query refresh, feature-aware navigation and applicable disabled creation actions. |
| Flutter | The owner subscription view includes features, capacity and access messages. The shared API publishes an entitlement refresh signal on denial, and the view refreshes on resume and business change. |
| Database and configuration | Existing plan versions, subscription and resource tables are reused. No migration or backfill. Managed enforcement defaults to disabled and was enabled only in the local fixture. |

The verified renewal boundary controls access, even before the lifecycle job records the transition. Legacy businesses without a subscription retain access. Existing tenant data, authorized exports, receipts, payment verification, refunds and fiscal corrections keep their ordinary authorization. [Rollout policy](../../subscriptions/entitlements.md) · [Feature coverage](../../subscriptions/feature-access.md)

## Verification

| Check | Actual result |
| --- | --- |
| Backend type check, build and Prisma validation | Passed. |
| Backend unit tests | 18 passed. |
| PostgreSQL regression suites | All seven passed using disposable databases and the existing migration history. The existing pg concurrent-query deprecation warning remains. |
| React type check, tests and production build | Passed. Nine tests passed. |
| Flutter formatting, analysis, tests and bundle build | Passed. Twenty-two tests passed. The bundle used an HTTPS fixture origin. |
| OpenAPI references, backlog JSON, Compose YAML and whitespace checks | Passed. |

The PostgreSQL fixtures cover optional legacy access, required plan selection for managed registration, pending and grace states, direct feature denial, tenancy and RBAC, concurrent outlet creation, rollback of failed default register provisioning, device enrollment, concurrent invitation acceptance, staff reactivation, disabled public guest access, expired-subscription payment verification and receipt issuance, plan version preservation, verified downgrade and overlapping plan transition and outlet creation. A losing PostgreSQL serialization conflict is retried and reevaluates the resulting capacity. Payment evidence was simulated.

## Remaining release gates

Approve legacy access and enrollment, grace periods, downgrade handling, and deployment policy. Complete approved SAAS-001 platform checkout and verify managed enforcement in staging before production rollout. No production tenant setting, subscription, or financial record was changed during this validation. [Downgrade policy](../../subscriptions/downgrade-policy.md)
