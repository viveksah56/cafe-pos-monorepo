# LAUNCH-001 — Web Cash POS Production Qualification

**Date:** 2026-12-06  
**Scope:** Web-based Cash POS pilot (`Khalti`, `eSewa`, `Fonepay`, `NEPALPAY`, live `CBMS`, paid `SaaS`, `Android`, and `iOS` deferred).  
**Current Decision:**
- **Staging Deployment:** **GO**
- **Live Production Launch:** **NO-GO** *(pending hosted staging deployment, TLS verification, off-host backup/restore rehearsal, and outlet tax sign-off)*

## 1. Launch Requirement Matrix

| Requirement | Status | Repository Evidence | Local Test Evidence | Hosted Test Evidence | Operator / Dependency | Remaining Action |
| --- | --- | --- | --- | --- | --- | --- |
| Deferred features disabled | `COMPLETE_VERIFIED` | `environment.schema.ts`, `fiscal.controller.ts` (`liveEnabled: false`) | `test:security`, `test:counter`, `45/45` E2E | Pending staging | DevOps | Verify `.env` on staging/prod |
| Production env template | `COMPLETE_VERIFIED` | `.env.production.example`, `docs/deployment/production-environment.md` | `environment.schema.ts` unit tests | Pending staging | DevOps | Populate distinct 32-byte keys |
| Docker & Nginx TLS config | `PARTIAL` | `docker-compose.production.yml`, `cafe-pos.production.conf.template` | Local Compose & API builds | Pending staging | Infra / Hosting | Provision host & TLS certs |
| Encrypted backup & restore | `PARTIAL` | `infrastructure/scripts/backup-postgres.mjs`, `restore-postgres.mjs` | Local disposable DB drill passed | Pending staging | Infra / DBA | Configure off-host storage & staging drill |
| Outlet tax & `NPR` policy | `PARTIAL` | `billing/taxes/`, `outlets.schema.ts` | `tax-calculator.test.ts`, `money.test.ts` | Pending sign-off | Finance / Owner | Approve pilot `taxEnabled`/`taxRateBps`/`taxInclusive` |
| Hosted 24-step POS & E2E | `PARTIAL` | `docs/deployment/staging-qualification.md`, `frontend/test/e2e/` | `45/45` Playwright local matrix | Pending staging | QA / Operator | Run against `https://<staging-host>` |
| Monitoring & runbook | `PARTIAL` | `docs/deployment/operations-runbook.md`, `/api/v2/health/ready` | `test:security`, health probe checks | Pending staging | Ops / Support | Connect uptime & disk/backup alerts |
