# Platform subscription billing

Owners use **Subscription** to prepare an activation or renewal invoice once the invoice policy is configured. Prices come from the stored plan version. The calculation uses integer NPR paisa and includes the policy reference, subtotal, tax and total as immutable snapshots. It never reads an outlet tax setting or writes to a restaurant receipt or tender. An invoice is open until verified payment or a safe void.

Invoice preparation requires both `PLATFORM_SUBSCRIPTION_POLICY_REF` and `PLATFORM_SUBSCRIPTION_TAX_BPS`. Without the pair, invoice preparation returns HTTP 503. The implemented calculation is an exclusive basis-point rate rounded half up on the invoice subtotal. Configure it only if it matches the approved platform policy. Restaurant fiscal and CBMS workflows are separate.

## Verified payment boundary

`backend/src/modules/subscriptions/billing/subscription-payment.service.ts` is the integration boundary for a future approved platform provider. It persists a pending attempt before initiation, scopes the payment to a platform merchant and immutable invoice amount, and validates authoritative correlation, amount, currency, transaction reference and timestamp. Verification and ledger effects occur in one serializable transaction. A successful result creates a receipt number and activates the correct term at the applicable boundary. Replaying evidence returns the previous result and cannot extend the subscription twice. A failed result leaves the invoice unpaid. An out-of-window confirmation requires review.

The invoice checkout route currently returns HTTP 503 after validating ownership. There is no public verification or callback endpoint, no active merchant adapter, and no fallback to outlet payment credentials. An approved adapter will need independently provisioned credentials, server-to-server verification, and a provider-specific callback and recovery contract. The integration tests exercise the ledger with generated fixture evidence.

The platform revenue view aggregates paid subscription invoices only, using exact numeric totals serialized as strings. It does not include unresolved collections or restaurant sales. Receipt numbers identify verified software payments. Production legal invoice format and numbering remain subject to approval.
