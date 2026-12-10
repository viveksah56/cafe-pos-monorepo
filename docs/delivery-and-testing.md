# Implementation Testing and Café Operations

This document lists rollout targets and acceptance scenarios. See the [validation record](refactoring/validation-results.md) for checks that ran against the current repository.


## Build order

| Phase | Build outcome | Acceptance checkpoint |
| --- | --- | --- |
| 0. Foundation | Independent Vite, Express and Flutter codebases, Prisma migrations, demo seed, tenant and outlet scope. | Browser can load current scoped session and fixture outlet through Express. The baseline migration provisions an empty local database. The API reports database readiness. |
| 1. Counter and preparation | Catalog, modifiers, register, cash tender, KOT and BOT, KDS, receipts, drawer close and audit. | Complete a mixed food and drink sale from a register, resend no tickets on retry, recover a failed printer and close the drawer. |
| 2. Dine-in and online service | Visits, table QR, split and partial checkout, pickup, delivery, settlement and test QR provider. | Two guests at one table share an order safely. Late or duplicate provider confirmations do not double credit. Cash on delivery has a named collector and open balance. |
| 3. Stock and finance | Stock units, recipes, purchases, counts, transfers, production, refunds, finance and scoped exports. | Reconcile inventory movements and the daybook down to the dish, goods receipt or original invoice. |
| 4. Multi-outlet and extensions | Central catalog, outlet overrides, role scope, consolidation, loyalty, optional fiscal integration, approved outbound adapters. | Prove outlet isolation and approved production credential, fiscal and continuity readiness for each outlet. |

## Test layers

- **Unit tests.** Pricing and allocation invariants, eligibility, date cutoffs, exact inventory conversions, permission decisions, and state transitions. Test decimal and currency boundaries as well as normal amounts.
- **Express and PostgreSQL integration tests.** Run production migrations against test PostgreSQL. Use actual database isolation and locking in tests of uniqueness, races, replays, partial fulfillment, and rollback.
- **API contract tests.** Validate request and response payloads and problem details against OpenAPI. Test public and device permissions and mutation headers. Run generated client types against the current contract.
- **Browser tests.** Automate sign-in, quick sale, guest menu, KDS, split tender, void and stock receive. Run keyboard tests at desktop and touch layouts on mobile and tablet. Verify cross-outlet query cache isolation.
- **Device and provider tests.** Use printer emulation and a real receipt and KOT printer. Exercise submission failure, USB unplug or LAN disconnect, device reconnection, unreadable fonts, width mismatch, and use of the wrong printer. Use provider sandbox data and invalid, repeated, delayed or mismatched callbacks.
- **Operational drills.** Exercise terminal loss, API restart, worker restart, PostgreSQL restoration, delayed reconciliation, and a documented manual fallback. Verify each failure leaves an observable and recoverable state.

## Acceptance suite

| Case | Observable result |
| --- | --- |
| Order with two lattes and a sandwich | Espresso station sees the latte quantities, choices and remarks. Hot Kitchen sees only the sandwich. Expo uses one pickup number. |
| Double tap with stable command key | One order, one dispatch, and one ticket per destination. Retrying the same key returns the saved result. |
| Same key with changed order payload | Conflict with no new order or payment. |
| Second terminal edits stale cart | The operator receives a conflict and sees current version without silent overwrite. |
| Cancel before prep | Reservation released and original item remains visible in history. |
| Cancel after prep and refund | Confirmed money is reversed once and prepared inventory is classified correctly. Station receives the linked change. |
| QR amount or merchant mismatch | Payment stays unresolved, is visible in review, and the bill balance is preserved. |
| Duplicate and late QR success | A verified provider event is posted once. After alternative payment, a late success is reconciled as overpayment rather than increasing revenue. |
| Reprint issued receipt after catalog change | Original invoice number, totals and applicable legal fields are reproduced. Copy is tracked. |
| Printer goes down after transmission | Job shows uncertain status, staff can check the kitchen, and the KDS order remains live. |
| Concurrent counter and QR for last item | Availability policy has a single winning reservation or a clearly defined backorder. The other operator receives an actionable result. |
| Receive 20 of 24 cartons | 20 go into stock, 4 remain outstanding, and an invoice for 24 triggers review. |
| Transfer 20, receive 18 | Transit and destination totals explain the two outstanding items until reviewed. |
| Day close has a cash difference | NPR 4,400 expected and NPR 4,370 counted produce negative NPR 30, with an attributed reason and approval requirement. |
| Provider deposit includes a fee | NPR 500 collected matches NPR 490 deposited plus NPR 10 fee. Sales remain correct. |
| Restricted staff export or SSE | Only permitted data appears. Test direct slugs, filters, cursor replay, lists, file exports and reconnect. |
| Failing background job | Retrying or replaying events applies the intended effect once. Failure reason and next action are visible. |
| Backup restore | Restore to an isolated environment, reconcile counts and references across orders, invoices, stock, tickets, payments and audit. |

## Production rollout checklist

1. Prepare staging with a realistic catalog, tax configuration agreed by the operator, bar and kitchen assignments, one register, realistic staff roles, and test tenders.
2. Train one person per role with short actions and recovery drills. Practice menu sold-out, adding a second round, payment review, drawer close, and printer recovery.
3. Run a quiet pilot and then a representative rush. Measure errors and service times. Targets for the pilot can include a first confirmed KDS display within two seconds on the outlet network and a clear operator recovery path for every failed transaction. Measure against the actual hardware and provider.
4. Validate payment merchant configuration and any applicable Nepal e-billing approvals, status checks and allowed outage procedure with the operator. Retain evidence of the production acceptance checks.
5. Establish monitoring, backup retention, restoration ownership, support escalation, and a documented deployment rollback or continuity plan. Place a short printed reference at the cashier and kitchen.
6. Reconcile each pilot shift with actual cash, digital provider reports, and observed stock. Expand to additional outlets only after the outlet-scoped access and journal checks pass.

## Staff quick procedures

### Open and close the register

Cashier signs in, verifies outlet and register, counts opening float, checks unresolved handover items and runs a sample ticket. The shift lead verifies printer and KDS status. At close, list unpaid sales and payments under review, enter actual cash, record variance, reconcile digital provider totals, and submit the drawer for approval or close under policy.

### During a payment timeout

Keep the original attempt open for review. Check the provider reference and current balance. Follow outlet policy before accepting another tender. If both payments settle, give finance the original references and route one through the refund or reconciliation procedure. Record who confirmed or resolved the final outcome.

### During a printer outage

Check power, paper, connections and bridge status. Look at the existing job before manually reprinting. Use the KDS or the approved preparation procedure if paper is unavailable. If the print outcome is uncertain, coordinate with the station to prevent preparing a duplicate.

### During an internet or application outage

Communicate the service state to staff. Use permitted local drafts and follow the outlet's approved manual preparation, payment, and invoice continuity procedure. Give fallback orders a unique reference. After recovery, reconcile confirmed payments and posted invoices first, import or associate fallback references, and resolve duplicates before closing.

## Continuous delivery gates

Each pull request runs lint, type checks, builds, API schema checks, migrations, and database integration tests. Run browser flows and test adapter scenarios in CI before a release. Require production migration review when a change affects invoice, payment, stock, or tenant scope. Observe checkout failure rates, payment age, KDS latency, job backlog and database capacity after deployment. For incidents, record who owns the recovery and which transactions need reconciliation.
