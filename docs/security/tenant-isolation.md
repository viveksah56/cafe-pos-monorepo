# Tenant isolation checks

Staff endpoints derive business scope from the authenticated session. Outlet endpoints validate active business and outlet membership, then bind resources to that outlet directly or through an owning order. Merchants configure and decrypt credentials by outlet and provider. Credential encryption also authenticates the merchant identifier and mode. Platform-wide access requires its dedicated permission. Public checkout and guest endpoints use narrowly scoped bearer capabilities and check that the owning business and outlet are active.

The query audit included outlet settings and membership, staff access, billing and settlements, payables, stock, reporting, devices, and guest and fiscal records. Tenant checks for transfer reads and transitions now bind both stock endpoints to the actor's business. Tender checkout and verification bind the tender and its parent bill to the same outlet. Settlement listings and claims also verify each confirmed tender or refund against its parent order. Fiscal refund and credit-note queries bind the outlet and original invoice. Stock reversals bind movements to stock in the same outlet.

The PostgreSQL integration suites check the following:

- A user from another business receives 404 for a foreign outlet, merchant profile, bill, or checkout attempt. Supplying the user's own outlet slug alongside a foreign payment slug also returns 404.
- Unconfigured outlets cannot use another business's merchant profiles. A legacy tender with a mismatched outlet and parent bill cannot appear on the bill or be opened or verified from the other outlet.
- A cross-business stock transfer is rejected. A malformed transfer injected through the test database is excluded from both businesses' listings and cannot be dispatched through the API.
- Missing permissions return 403. Invalid CSRF tokens or disallowed origins are rejected before mutation.

These are application-level guards. PostgreSQL retains the existing foreign keys and migration history. See the [tenancy tests](../../backend/test/integration/tenant.integration.test.ts), [operations tests](../../backend/test/integration/counter.integration.test.ts), and [authentication tests](../../backend/test/integration/auth.integration.test.ts).
