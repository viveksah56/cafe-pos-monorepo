# Test Execution Results (QA-002)

**Audit date** 2026-12-12

**Environment** macOS, Node.js 26, Flutter 3.50.1, and disposable local PostgreSQL 18 databases. GitHub Actions runs the repository checks on Node.js 24 and the pinned Flutter revision.

## 1. Backend Tests

| Suite | Command | Result | Scope |
| --- | --- | --- | --- |
| TypeScript & Prisma | `cd backend && npm run check` | **PASSED** (0 errors) | `prisma generate` + `tsc --noEmit` across all 27 MVC modules |
| Production Build | `cd backend && npm run build` | **PASSED** | `tsc -p tsconfig.build.json && tsc-alias` |
| Unit Tests | `cd backend && npm run test:unit` | **40 / 40 PASSED** | Tax math, CBMS payloads, entitlements, gateways, crypto, TOTP, recovery, mail, sync, loyalty, delivery |
| Auth Integration | `test:auth` | **PASSED** | Sign-in, sessions, CSRF, staff invitations, password reset |
| Counter Integration | `test:counter` | **PASSED** | POS orders, KDS, billing, cash drawer, settlements, fiscal |
| Tenant Integration | `test:tenant` | **PASSED** | Multi-tenant isolation, outlets, branding |
| Security Integration | `test:security` | **PASSED** | HTTPS enforcement, CORS, cookies, rate limiting |
| Contract Tests | `test:contract` | **PASSED** | 65 of 233 operations exercised and all 233 mounted operations matched the OpenAPI inventory |
| Audit Integration | `test:audit` | **PASSED** | Role-privileged audit log, device metadata, immutability |
| Subscription Integration | `test:subscription` | **PASSED** | Plan lifecycle, trials, invoices, renewals |
| Entitlements Integration | `test:entitlements` | **PASSED** | Quotas, feature flags, concurrency |
| MFA & Recovery Integration | `test:mfa-recovery` | **PASSED** | TOTP enrollment, recovery codes, step-up |
| UX-001 Integration | `test:ux001` | **PASSED** | Offline sync idempotency, loyalty ledger, delivery lifecycle, tenant isolation |

## 2. Frontend Tests

| Suite | Command | Result | Scope |
| --- | --- | --- | --- |
| TypeScript Check | `cd frontend && npm run check` | **PASSED** (0 errors) | `tsc -p tsconfig.json` |
| Unit & Architecture Tests | `cd frontend && npm test` | **11 / 11 PASSED** | API module boundaries, response envelopes, money formatting, entitlements, payment recovery |
| Production Build | `cd frontend && npm run build` | **PASSED** | `tsc` + `vite build` |

## 3. End-to-End Browser Matrix (`test:web`)

- **Command** `node scripts/test-postgres.mjs test:web` from `backend/` with `DATABASE_URL` pointing to the isolated local PostgreSQL instance
- **Result:** **45 / 45 PASSED** (0 failed)
- **Projects Executed:** `auth-setup`, `chromium-auth`, `chromium` (1440×980 & 390×844), `tablet` (820×1180), `mobile` (Pixel 7), `firefox`, `webkit`.

## 4. Flutter Mobile (`app/`)

- Dependency resolution with the lockfile, formatting, analysis, and the production-mode Flutter bundle passed from a clean copy.
- All 41 Flutter tests passed.
- The Android staging debug APK built and installed on an emulator. Both integration tests passed using fixture payment responses and a mocked printer transport.
- The iOS project file passed syntax validation. The simulator and signed release builds require full Xcode and the release configuration. [Signed release requirements](../mobile/release-checklist.md)

## 5. Operations and dependencies

- Both local k6 scenarios met their configured thresholds. Baseline p95 latency was 3.24 ms and authenticated multi-tenant p95 latency was 24.03 ms.
- An encrypted PostgreSQL backup restored the fixture row into a separate disposable database.
- The full and production-only npm audits for the backend and frontend reported zero vulnerabilities.

## 6. Hosted checks

Both push-triggered workflows completed successfully on `main`, including ingress configuration and browser and API contracts. [Main checks](https://github.com/viveksah56/cafe-pos-monorepo/actions/runs/48624576077) · [Browser and API contracts](https://github.com/viveksah56/cafe-pos-monorepo/actions/runs/48624575886)
