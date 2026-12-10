# Issue Tracker (QA-002)

**Last Verified:** 2026-12-06

| ID | Severity | Module | Root Cause | Business Impact | Fix & Regression Evidence | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `ISS-001` | **P1 – High** | `delivery` | `createDelivery` did not verify `orderSlug` belonged to `outletSlug` and `actor.businessSlug`. | Orphan or cross-tenant/cross-outlet delivery linkage. | `orders` ownership check in `serializableTransaction`; `test:ux001` asserts `404` on unknown `orderSlug`. | `Verified` |
| `ISS-002` | **P1 – High** | `loyalty` | `redeemLoyaltyPoints` lacked duplicate-redemption check on `(business_slug, "REDEEM", "bill", billSlug)`. | Retries could double-debit customer loyalty points. | Idempotency check returns `{ duplicate: true, pointsRedeemed: 0 }`; `test:ux001` verifies replay protection. | `Verified` |
| `ISS-003` | **P2 – Medium** | `delivery` | `transitionDeliveryStatus` allowed `codRemitted: true` with `0` collected cash on COD orders. | Distorted COD cash reconciliation. | Rejects `codRemitted: true` with `400 COD_COLLECTION_REQUIRED` when collected cash `<= 0`. | `Verified` |
| `ISS-004` | **P2 – Medium** | `loyalty` | `awardLoyaltyPoints` returned `pointsBalance: 0` when `points <= 0`. | False `0` balance displayed for existing loyalty members. | Queries and returns actual `loyalty_accounts.points_balance`. | `Verified` |
| `ISS-005` | **P2 – Medium** | `kitchen` | `advanceTicket` checked `state: { not: "handed_over" }` when auto-completing parent order. | Cancelled sibling ticket could block order handoff status. | Updated check to `state: { in: ["queued", "preparing", "ready"] }`. | `Verified` |
| `ISS-006` | **P3 – Low** | `tables` | `releaseTable` mutated `guest_orders` before checking `!table.party_size \|\| unpaid`. | Unnecessary mutation before throwing `409 TABLE_OPEN_ORDERS`. | Moved `TABLE_OPEN_ORDERS` guard before `guest_orders` update. | `Verified` |
| `ISS-007` | **P3 – Low** | `synchronization` | `resolveSyncConflict` allowed re-resolving already `resolved`/`discarded` conflicts. | Allowed overwriting audit/resolution notes. | Added `409 SYNC_CONFLICT_ALREADY_RESOLVED` guard. | `Verified` |
| `ISS-008` | **P3 – Low** | `subscriptions` UI | Duplicate status badge in `PageHeader` and `Card` on `subscription-page.tsx`. | Strict-mode selector collision and redundant badge. | Removed duplicate `PageHeader` badge; `45/45` E2E tests pass. | `Verified` |
