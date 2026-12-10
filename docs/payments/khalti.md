# Khalti Web Checkout qualification

Use the outlet merchant profile and the secret issued by the corresponding merchant dashboard. The adapter authorizes each server request with the merchant key. It sends the reserved NPR amount in integer paisa and uses the immutable tender slug as the purchase order reference. Cafe POS rejects amounts below 1,000 paisa before reservation. Confirm the minimum and limits for the specific merchant product during qualification. [Khalti Web Checkout](https://docs.khalti.com/khalti-epayment/)

| Environment | Server API host | Hosted checkout host |
| --- | --- | --- |
| Sandbox | `dev.khalti.com` | `test-pay.khalti.com` |
| Live | `khalti.com` | `pay.khalti.com` |

A Khalti initiation persists its checkout reference and expiry. A returned URL must use HTTPS and match the configured environment. A mismatched redirect, invalid response or uncertain initiation moves the tender to review without creating a second provider request.

Staff verify the original `pidx` with the saved merchant credentials. The lookup amount and `pidx` must both match. Completion additionally requires a transaction ID and a consistent refund indicator. `Pending` and `Initiated` retain the reservation. Matching `Expired` and `User canceled` responses close the attempt, including the documented HTTP 400 lookup variants. Refund and unknown statuses require review. [Khalti lookup](https://docs.khalti.com/khalti-epayment/#payment-verification-lookup)

Current external status is **unqualified**. Obtain an approved merchant sandbox account, hosted checkout evidence, mobile device evidence and redacted settlement and missing-`pidx` recovery evidence. [Sandbox procedure](sandbox-testing.md)
