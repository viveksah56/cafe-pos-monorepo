# Audit Discrepancies & Reconciliation Log (QA-003)

**Reconciliation Date:** 2026-12-06

| # | Area | Discrepancy Found | Root Cause | Resolution |
| --- | --- | --- | --- | --- |
| 1 | `remaining-tasks.json` summary counters | `summary.statusCounts` reported `COMPLETE_VERIFIED: 12` and `PARTIAL: 7` while the 25 `tasks` records contained `11` `COMPLETE_VERIFIED`, `8` `PARTIAL`, and `6` `EXTERNAL_BLOCKER`. | Manual count drift during QA-002 summary update. | Recalculated `summary.statusCounts` programmatically from `tasks` (`11` / `8` / `6`, total `25`). |
| 2 | Migration count in historical reports | Older Nov 29 / Dec 4 audit docs cited `21` Prisma migrations and `9/9` frontend unit tests. | Two subsequent migrations (`20261204000400_saas003_dynamic_and_custom_plans`, `20261204000500_platform001_admin_workspace`) and 2 frontend unit tests were added later. | Preserved historical reports as dated snapshots; updated canonical QA-003 docs to reflect `23` migrations and `11/11` frontend unit tests. |
| 3 | Playwright E2E test count | Older docs cited `27/27` E2E tests; later runs executed `43` (Chromium-only) and `45` (full matrix with Firefox & WebKit). | Expansion of `route-design.spec.ts` and `workspace.view.spec.ts` across viewports and browsers. | Recorded exact `45/45` full-matrix result in [test-results.md](test-results.md) and [current-status.md](current-status.md). |
| 4 | Mobile vs Mobile-Browser classification | Risk of conflating Playwright mobile viewport (`390px` / `Pixel 7`) passes with native Flutter verification. | Both test mobile UI layouts, but only `app/` covers native Dart, ESC/POS, and deep links. | Explicitly separated Playwright mobile-browser passes (`WEB-001`) from native Flutter blockers (`MOB-001`, `MOB-002`). |
