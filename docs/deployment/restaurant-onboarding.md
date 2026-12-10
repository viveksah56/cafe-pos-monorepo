# Restaurant Onboarding Checklist (`DEPLOY-001`)

Complete with an authorized **Platform Admin** / **Owner** account:

- [ ] **1. Business creation:** Create tenant business in `/platform-admin/businesses` (or owner registration).
- [ ] **2. Outlet creation & tax settings:** Create outlet in `/outlets` with `NPR` currency and approved `taxEnabled`, `taxRateBps`, and `taxInclusive`.
- [ ] **3. Staff & roles:** Invite staff in `/staff`, assign roles (`Manager`, `Cashier`, `Server`, `Kitchen`), and share single-use invite links securely.
- [ ] **4. Kitchen stations & dining tables:** Configure bar/kitchen stations in `/outlets/:slug/equipment` and dining tables in `/outlets/:slug/floor`.
- [ ] **5. Menu & opening stock:** Add products, variants, modifiers, and recipes in `/outlets/:slug/menu` and `/inventory`.
- [ ] **6. Cash register:** Create register in `/equipment` and open today's drawer with opening float in `/daybook`.
- [ ] **7. Pilot test cycle:** Place a test dine-in/counter order -> advance kitchen prep/expo -> settle cash payment -> print browser receipt -> close drawer with physical count -> verify daybook & audit log.
- [ ] **8. Staff training:** Train cashiers, servers, baristas, and managers on shift closeout and manual refund/void approvals.
