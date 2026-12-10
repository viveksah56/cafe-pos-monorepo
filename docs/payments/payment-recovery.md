# Payment recovery

Cafe POS reserves a digital payment on its bill before checkout. The tender slug is the internal correlation reference. The durable tender also binds the bill, outlet, merchant profile, expected amount and currency. The merchant profile cannot be disabled or changed while payments are pending.

| Recovery status | Meaning | Bill effect |
| --- | --- | --- |
| `created` | Reserved amount with no issued checkout | Reserved |
| `initiating` | Khalti initiation claimed in PostgreSQL | Reserved |
| `pending` | Existing provider checkout awaits verification | Reserved |
| `requires_review` | Timeout, interruption, expiry, missing reference, or uncertain or conflicting evidence | Reserved |
| `verified_success` | Provider lookup confirms the original attempt | Added to the confirmed total once |
| `verified_failed` | Authoritative cancellation or proof that a new checkout was never issued | Reservation released once |

A Khalti initiation claim cannot be repeated. An interrupted claim becomes visible as a review after 30 seconds. An expired link also becomes visible in the queue without changing the balance. eSewa QR redisplay uses the same transaction UUID and fixed checkout expiry. Once it enters review or expires, Cafe POS stops serving the link. A form already delivered to a browser cannot be revoked by Cafe POS. The browser return page is informational. Visiting it has no effect on the ledger.

## Staff workflow

1. Open **Payment review** in the outlet workspace. Select the tender to see its expected amount, bill and attempt references, reason, last attempted lookup and up to 100 recent audit events.
2. Verify the original attempt where a supported provider lookup is available. A pending or inconclusive result keeps the amount reserved. If a lookup confirms payment or an authoritative cancellation, the server applies that outcome transactionally.
3. Escalate unresolved cases. Enter an approved merchant support case reference if available. Case references are stored in the outlet-scoped audit history. Use the provider's approved support channel for documents and screenshots.
4. Release the reservation through **Release unissued payment** only when offered. The server checks that a newly tracked attempt never had a checkout claim, link issuance or provider reference. It rejects the release if the record changed concurrently.

`payment.review` allows access to the queue and details for an assigned outlet. Owner, Finance, Shift Manager and Cashier presets have this permission. `payment.reconcile` allows review verification, escalation and release. Owner and Finance presets have it. Existing Billing provider verification remains available to staff with `payment.create`. React exposes the review actions. Flutter provides the queue and detail viewing with status refresh, and retains the existing Billing verification flow.

## API

Routes are under `/api/v2/outlets/:outletSlug/payments/reviews`. Lists accept `limit` and `cursor`. Details use `/:tenderSlug`; writes use `/:tenderSlug/verify`, `/:tenderSlug/escalate` and `/:tenderSlug/resolve`. Writes require the staff cookie, allowed Origin, CSRF token and Idempotency-Key. Escalation and release also require the current `expectedVersion`. An HTTP 200 lookup reports the recorded outcome in `data.paymentStatus`. See the [API contract](../api/openapi.json).

After an ambiguous checkout, use **Verify status** or **Payment review**. Do not create a replacement to bypass a reservation. Provider-backed resolution and external case handling are described in the [reconciliation procedure](reconciliation.md).
