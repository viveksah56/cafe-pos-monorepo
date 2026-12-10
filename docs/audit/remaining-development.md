# Remaining Development Backlog (QA-003)

**Reconciliation Date:** 2026-12-06  
This document separates **code/configuration work we can build or wire internally** from **external blockers** (see [remaining-external-blockers.md](remaining-external-blockers.md)).

## P0 — Critical / Launch-Blocking Development Work

1. **`SEC-002` — Shared Multi-Replica Rate Limiting & Staging TLS Wiring**
   - **Affected Files:** `backend/src/middleware/rate-limit.middleware.ts`, `backend/src/config/environment.schema.ts`, `docker-compose.production.yml`
   - **Remaining Work:** Add optional Redis-backed rate-limit store for horizontal API scaling; verify Nginx + Express trusted proxy IP alignment in staging.
   - **Acceptance Test:** `test:security` + multi-replica `429` verification in staging.

2. **`FIN-002` — Immutable Tax Policy & Fiscal Snapshot Sign-Off**
   - **Affected Files:** `backend/src/modules/billing/taxes/`, `backend/src/modules/billing/fiscal/`
   - **Remaining Work:** Confirm statutory tax rounding/exemption rules with tax advisor and ensure snapshot-backed fiscal documents are locked to approved tax policies.
   - **Acceptance Test:** `tax-calculator.test.ts` + `cbms-qualification.test.ts` + `test:counter`.

3. **`SAAS-001` & `SAAS-002` — Commercial Policy Config & Legacy Onboarding Remediation**
   - **Affected Files:** `backend/src/modules/subscriptions/`, `backend/src/config/environment.schema.ts`
   - **Remaining Work:** Configure `PLATFORM_SUBSCRIPTION_POLICY_REF`, `PLATFORM_SUBSCRIPTION_TAX_BPS`, and `SUBSCRIPTION_ENFORCEMENT=managed`; finalize legacy tenant onboarding/grace/downgrade policy; wire live platform checkout provider credentials.
   - **Acceptance Test:** `test:subscription` + `test:entitlements`.

4. **`PAY-001` — Khalti Missing-Reference Reconciliation Runbook & Edge Handling**
   - **Affected Files:** `backend/src/modules/payments/recovery/`, `backend/src/modules/payments/gateways/khalti/`
   - **Remaining Work:** Finalize operator reconciliation workflow for Khalti timeouts occurring before `pidx` persistence.
   - **Acceptance Test:** `payment-recovery.test.ts` + `payments.spec.ts`.

---

## P1 — High Priority Development Work

5. **`SEC-003` — Scheduled Audit Archival & Retention Job Verification**
   - **Affected Files:** `backend/src/modules/audit/jobs/audit-retention.job.ts`, `backend/src/modules/audit/archival/`
   - **Remaining Work:** Wire scheduled execution (cron/worker) in `docker-compose.production.yml` and verify archive checksum export in staging.
   - **Acceptance Test:** `test:audit` + `audit-retention.unit.test.ts`.

---

## P2 — Medium Priority Development Work

6. **`AUTH-001` — Outbound Email Transport for Invitations & Password Resets**
   - **Affected Files:** `backend/src/modules/staff/`, `backend/src/modules/auth/`
   - **Remaining Work:** Integrate production SMTP/transactional email provider to dispatch invitation and password-reset links (currently returned to the issuing admin/owner in UI).
   - **Acceptance Test:** `test:auth` + `test:mfa-recovery` + staging email delivery test.

7. **`SCL-001` — Load & Capacity Baseline Execution**
   - **Affected Files:** `performance/k6/config.js`, `performance/k6/scenarios/`
   - **Remaining Work:** Execute `k6` load scenarios against staging and record p95/p99 latency and DB pool (`DATABASE_POOL_MAX`) saturation thresholds.
   - **Acceptance Test:** `npm run test:load` (`backend/scripts/run-load.mjs`).
