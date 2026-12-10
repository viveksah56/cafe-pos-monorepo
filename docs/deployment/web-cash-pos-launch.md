# Web Cash POS Launch Qualification (`LAUNCH-001`)

**Scope:** Controlled Web-based Cash POS pilot.

## 1. Frozen Launch Scope
- **Included:** Platform administration, businesses & outlets, staff & RBAC, POS & orders, kitchen prep & expo, dining tables & guest QR ordering, held & scheduled orders, bills & split bills, cash payments & refunds, cash registers & daybook, browser receipts, inventory & purchasing, customers & loyalty, delivery & COD, reports & dashboards, and audit logs.
- **Excluded (Deferred, Fail-Closed):** Khalti, eSewa, Fonepay, NEPALPAY (`ENABLE_MERCHANT_PAYMENTS=false`, `QUALIFIED_LIVE_PAYMENT_PROVIDERS=""`), Live IRD CBMS submission (`liveEnabled: false` in `fiscal.controller.ts`), Paid self-service subscriptions (`SUBSCRIPTION_ENFORCEMENT=off`), Android & iOS native app distribution, and physical ESC/POS printer qualification.

## 2. Rollout Sequence
1. Provision staging host and deploy with `docker-compose.production.yml` + TLS.
2. Execute staging backup and restoration drill (`backup-postgres.mjs` -> `restore-postgres.mjs`).
3. Run the 24-step hosted POS verification and Playwright `test:web` against the staging URL.
4. Obtain written sign-off on pilot outlet tax settings (`taxEnabled`, `taxRateBps`, `taxInclusive`, `NPR`).
5. Provision production, create authorized business/outlet/staff accounts (no demo seed data), and open controlled pilot.
