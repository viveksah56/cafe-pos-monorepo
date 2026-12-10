# Production Launch Scope Matrix (QA-003)

**Reconciliation Date:** 2026-12-06

| Launch Scope | Decision | Mandatory Gates | Deferred / Non-Blocking |
| --- | --- | --- | --- |
| **1. Local development** | `READY` | Local PostgreSQL, 23 migrations, `npm test`, `test:web` (`45/45`). | `PAY-002`, `PAY-003`, `FIS-001`, `MOB-001`, `MOB-002` |
| **2. Hosted staging** | `CONDITIONALLY_READY` | Deploy `docker-compose.production.yml` + TLS (`SEC-002`, `OPS-001`), run `WEB-001` & `SCL-001` (`k6`) against staging URL. | `PAY-003`, `FIS-001`, `MOB-001`, `MOB-002` |
| **3. Controlled cash-only pilot** | `CONDITIONALLY_READY` | `NPR` currency (`FIN-001`), approved outlet tax settings (`FIN-002`), `ENABLE_MERCHANT_PAYMENTS=false`, live CBMS disabled, hosted staging gates (`OPS-001`, `SEC-002`). | `PAY-002`, `PAY-003`, `FIS-001`, `SAAS-001` public checkout |
| **4. Digital payment pilot** | `NOT_READY` | All cash-only gates + `PAY-001` & `PAY-002` (live Khalti/eSewa merchant credentials, callback/lookup qualification). | `PAY-003` (Fonepay/NEPALPAY remain disabled unless explicitly contracted) |
| **5. Paid public SaaS** | `NOT_READY` | All staging gates + `SAAS-001` & `SAAS-002` (approved commercial/tax terms, `PLATFORM_SUBSCRIPTION_POLICY_REF`, live platform checkout), `AUTH-001` (SMTP), `SEC-003` (archival cron). | `PAY-003`, `FIS-001` (unless advertised in plan) |
| **6. Android release** | `NOT_READY` | `MOB-001` (Flutter CI, Android SDK, production keystore signing) + `MOB-002` (physical printer & payment return qualification). | iOS signing (`MOB-001` iOS) |
| **7. iOS release** | `NOT_READY` | `MOB-001` (full Xcode, Apple Team ID, provisioning profiles) + `MOB-002` (physical iPhone/iPad qualification). | Android keystore |
| **8. Fiscal-enabled production** | `NOT_READY` | `FIN-002` (approved statutory tax snapshots) + `FIS-001` (IRD CBMS taxpayer credentials and acknowledged live submissions). | `PAY-003` |
