# Provider reconciliation

## Authoritative evidence

| Provider | Available automated evidence | Missing reference or exception |
| --- | --- | --- |
| Khalti | The original server-issued `pidx`, looked up with the attempt's merchant credentials. The response must match the pidx and expected amount in paisa. Completed payments also require a transaction ID. | Keep the amount reserved when the `pidx` is missing. Escalate with the Cafe POS tender slug used as `purchase_order_id` and the original amount. The published lookup requires `pidx`; provider-authorized recovery of the missing reference has to be qualified. |
| eSewa | The original transaction UUID, expected amount and outlet merchant product code. The response must match all three and provide `ref_id` for a completed payment. | Pending, not-found, ambiguous, unknown and refund results can require review. A local link expiry does not release the reservation. |

References and expected amounts come from the stored attempt. Configuration changes are blocked while attempts are pending, preserving the merchant credential used for verification. Verification calls the provider outside the database transaction. The transaction rechecks the original attempt and bill, applies the outcome, increments the bill version and writes the audit event. It rejects duplicate payout references within the merchant and environment for attempts with a recorded merchant scope. Provider callbacks do not book payments or release holds. [Khalti Web Checkout](https://docs.khalti.com/khalti-epayment/#payment-verification-lookup) · [eSewa ePay](https://developer.esewa.com.np/pages/Epay)

## External case procedure

1. Capture the outlet, bill, tender slug, expected NPR amount, approximate time and any displayed provider reference from Payment review.
2. Open a case through the merchant's approved provider channel and attach its case reference in Cafe POS. Keep raw statements, secrets, payment payloads and customer evidence in that approved channel.
3. Leave the tender reserved until an authorized integration can validate the original attempt. Cafe POS does not accept operator-entered provider references or manual success or failure verdicts. Screenshots and customer claims do not close a case.
4. Qualify the provider's merchant-only process on a test merchant before enabling recovery for missing references in production. Confirm support permissions, authoritative matching, reversal handling and the approval and audit process for any future manual resolution.

Historical confirmed attempts retain their original references and outlet-level uniqueness. The migration does not infer the historical merchant scope of records whose merchant profile may have changed. Review historical duplicates separately if onboarding an existing merchant. No Fonepay or NEPALPAY reconciliation is enabled.

## Settlement qualification

After matching provider and tender records, use the outlet's Settlements page to compare the manual deposit entry to the merchant statement. Confirm that gross payments minus refunds and fees equals the actual deposit. Record the redacted statement or deposit reference through the merchant's approved process. The API rejects mismatched totals, out-of-scope tenders and already matched items. An API lookup confirms the shopper payment. Settlement requires separate evidence that funds reached the outlet.

For each provider, capture a paid example, one cancellation or expiry, and an unresolved case. Record the tender reference alias, receipt amount, verified provider amount, fees, net deposit and settlement date. Open an approved provider case for a mismatch and leave it unresolved until evidence is available. Cafe POS records operator reconciliation and approved case references. Provider-specific settlement ingestion and external refunds depend on the merchant contract.
