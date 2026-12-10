# eSewa ePay qualification

Use the outlet's merchant product code and its ePay signing secret. The adapter signs the total amount, transaction UUID and product code in that order with HMAC-SHA256 and Base64 output. The tender slug is the transaction UUID. The NPR decimal amount is formatted from the saved integer paisa. Bill amounts remain authoritative. [eSewa ePay](https://developer.esewa.com.np/pages/Epay)

| Environment | Checkout form host | Transaction status host |
| --- | --- | --- |
| Sandbox | `rc-epay.esewa.com.np` | `rc.esewa.com.np` |
| Live | `epay.esewa.com.np` | `esewa.com.np` |

The customer QR opens a short-lived Cafe POS checkout page that presents the amount and submits a signed eSewa form. Staff verify from Billing. The server compares the saved product code, UUID and exact amount with the status response. A `COMPLETE` result requires `ref_id`. An independently matched `CANCELED` result closes the attempt. `PENDING` holds the balance. `NOT_FOUND`, `AMBIGUOUS`, refund states and unknown results can require review. A customer can submit a form before its local link expires and finish later. Local expiry alone never clears the reservation.

Current external status is **unqualified**. Obtain an approved merchant sandbox profile, the merchant's exact signed browser-return transport or notification specification, Android/iOS evidence and a redacted provider statement or deposit record. [Sandbox procedure](sandbox-testing.md)
