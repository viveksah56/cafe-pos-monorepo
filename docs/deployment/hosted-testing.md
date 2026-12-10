# Hosted Verification Procedures (`DEPLOY-001`)

Run only against **staging** (never run destructive integration suites against live production):

1. **HTTPS, Redirects & Health Probes:**
   ```bash
   curl -I http://<your-domain>/api/v2/health/live     # Expect 308 -> https://
   curl -fsS https://<your-domain>/api/v2/health/live  # Expect {"data":{"status":"ok"}}
   curl -fsS https://<your-domain>/api/v2/health/ready # Expect {"data":{"status":"ready"}}
   ```
2. **Secure Cookies, CSRF & CORS:**
   - Sign in on `https://<your-domain>/sign-in` and verify `Set-Cookie` includes `HttpOnly`, `Secure`, `SameSite=Lax`.
   - Confirm cross-origin `POST` without valid `Origin`/`CSRF` is rejected (`403`).
3. **Hosted Playwright Browser Matrix:**
   ```bash
   cd frontend
   E2E_WEB_URL=https://<staging-domain> npx playwright test test/e2e/route-design.spec.ts test/e2e/workspace.view.spec.ts
   ```
4. **Backup Restoration & Rollback Rehearsal:**
   - Run `infrastructure/scripts/backup-postgres.mjs`, restore into a disposable staging DB with `restore-postgres.mjs`, record recovery time, and verify `rollback.md` steps.
