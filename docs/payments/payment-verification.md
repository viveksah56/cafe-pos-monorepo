# Payment verification

1. Reserve an amount against the outlet bill. Cafe POS records its amount, currency, merchant profile and provider before opening checkout.
2. Open the existing checkout. An uncertain initiation stays reserved in Payment review.
3. From the bill, choose **Verify status**. Express loads the attempt within the caller's business and outlet, then queries the matching provider using the saved merchant profile.
4. Check the returned `data.paymentStatus`. The operation envelope can report success for a pending or failed payment. A confirmed payment requires matching authoritative provider evidence and a successful ledger update.
5. Issue the receipt when the bill balance is zero. Finance then compares the confirmed tender with its provider settlement evidence.

The server checks the provider reference and amount. eSewa also has a product code in its status reply. A conflicting reference, amount, merchant profile or outcome stays reserved for review. Retry verification explicitly when new evidence may be available. Repeated matching verification cannot increase the collected amount twice.

See the [callbacks](callbacks.md), [recovery](payment-recovery.md) and [reconciliation](reconciliation.md) procedures.
