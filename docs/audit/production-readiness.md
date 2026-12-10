# Production Readiness Assessment (QA-002)

**Audit Date:** 2026-12-06

| Launch Scope | Status | Rationale & Required Controls |
| --- | --- | --- |
| **Local development** | `READY` | Backend (`23` Prisma migrations), React frontend, `36/36` backend unit tests, `11/11` frontend unit tests, `10/10` PostgreSQL integration/contract suites, and `45/45` Playwright browser tests pass locally. |
| **Web & backend staging** | `CONDITIONALLY_READY` | Application builds, security headers, and E2E matrix pass locally; requires deploying with `docker-compose.production.yml`, staging TLS certificates, and running `WEB-001` against the hosted URL. |
| **Cash-only restaurant pilot** | `CONDITIONALLY_READY` | Core POS, KDS, floor, billing, cash drawer, inventory, and reporting workflows pass end-to-end. Restrict to `NPR`, approved outlet tax settings, disabled digital gateways, and disabled live CBMS submission. |
| **Digital payment pilot** | `NOT_READY` | Blocked on `PAY-002` (live Khalti/eSewa merchant credentials, sandbox/production return verification) and `PAY-003` (Fonepay/NEPALPAY specifications and certification; both fail closed by design). |
| **Paid public SaaS launch** | `NOT_READY` | Blocked on `OPS-001` (live backup/restore drill & monitoring), `SEC-002` (hosted TLS & shared rate-limit store across replicas), `SAAS-001`/`SAAS-002` (approved commercial/tax terms & live platform checkout), and `AUTH-001` (production email transport). |
| **Android release** | `NOT_READY` | Blocked on `MOB-001` (`flutter` CLI, Android SDK, release keystore signing, and CI build verification) and `MOB-002` (physical printer & payment return verification). |
| **iOS release** | `NOT_READY` | Blocked on `MOB-001` (full Xcode, Apple Developer Team ID, provisioning profiles) and `MOB-002` (physical iPhone/iPad qualification). |
| **Fiscal-enabled production** | `NOT_READY` | Blocked on `FIN-002` (approved statutory tax treatment) and `FIS-001` (IRD CBMS taxpayer credentials and live submission acknowledgment). Live CBMS submission remains disabled by default. |
