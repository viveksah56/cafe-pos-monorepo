# Launch Checklist (QA-002)

**Audit Date:** 2026-12-06

## 1. Local & Staging Gates (Verified)
- [x] Backend TypeScript check & Prisma schema generation (`npm run check`, 23 migrations)
- [x] Backend unit tests (`36/36`) and production build (`npm run build`)
- [x] PostgreSQL integration & contract suites (`10/10` suites)
- [x] Frontend TypeScript check, unit/architecture tests (`11/11`), and Vite production build
- [x] Full Playwright E2E matrix (`45/45` across Chromium, Tablet, Mobile, Firefox, WebKit)
- [x] Dependency vulnerability audit (`npm audit --omit=dev` = 0 vulnerabilities in backend and frontend)

## 2. External & Operational Launch Gates (Pending)
- [ ] **OPS-001**: Deploy to staging via `docker-compose.production.yml` with TLS certificates and run backup/restore + rollback drill
- [ ] **SEC-002**: Verify hosted TLS, secure cookies, and shared rate-limit store across API replicas
- [ ] **SCL-001**: Run `performance/k6` load tests against staging
- [ ] **PAY-002 / PAY-003**: Obtain and qualify live Khalti/eSewa merchant credentials (and Fonepay/NEPALPAY specs if enabled)
- [ ] **FIN-002 / FIS-001**: Obtain statutory tax approval and IRD CBMS taxpayer authorization before enabling live fiscal submission
- [ ] **SAAS-001 / SAAS-002**: Approve commercial/tax terms and enable live platform checkout provider
- [ ] **AUTH-001**: Configure production outbound email transport for invitations/password resets
- [ ] **MOB-001 / MOB-002**: Run Flutter CI release builds with production Android keystore and Apple Xcode signing, and test physical printers/devices
