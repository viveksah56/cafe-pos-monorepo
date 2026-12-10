# Browser end-to-end tests

Playwright uses the compiled Vite app, an Express fixture server and a migrated local PostgreSQL database. The working directory for these commands is the repository root.

```sh
npm --prefix backend ci
npm --prefix backend run db:generate
npm --prefix frontend ci
npm --prefix frontend run build
npm --prefix frontend exec -- playwright install chromium firefox webkit
(cd backend && node --env-file=.env scripts/test-postgres.mjs test:web)
npm --prefix frontend run test:e2e:report
```

The backend `.env` supplies the local PostgreSQL connection used to create a fresh test database. Set `TEST_PGADMIN_HOST=/tmp` if local administrative access uses that Unix socket. See [Test fixtures](test-fixtures.md) for the execution model.

Chromium runs the functional suite and desktop, tablet and mobile layout checks. Firefox and WebKit run the keyboard and layout compatibility scenario. Set `E2E_CHROMIUM_ONLY=1` for the pull request matrix. Use `E2E_WEB_URL` and `E2E_API_URL` to choose other explicit loopback HTTP ports when 4175 and 4301 are occupied. A single worker keeps fixture writes deterministic. The runner creates fresh auth state for every execution.

HTML reports are under `frontend/playwright-report/`. Failed workflow screenshots, videos and traces are under `frontend/test-results/`. Login and auth setup recording is disabled. CI uploads JUnit and route coverage only. Any locally retained browser diagnostic may hold fixture state.

For focused debugging, set `E2E_PLAYWRIGHT_MODE=debug` or `E2E_PLAYWRIGHT_MODE=ui` before invoking the disposable database runner. The database and browser auth state live until the Playwright process exits. Test cases are mapped in the [role workflow matrix](role-workflow-matrix.md).
