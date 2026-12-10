# Approved payment sandbox qualification

Keep production gateways disabled until each merchant provider passes independently.

| Evidence | Khalti | eSewa |
| --- | --- | --- |
| Merchant access | Approved checkout sandbox merchant and credentials issued for that account | Approved ePay test merchant and product code |
| Return evidence | Approved HTTPS return URL, cancellation and callback followed by authoritative lookup | Approved HTTPS return URL and exact signed success transport if callback ingestion is required |
| Recovery | Lost initiation and approved missing-`pidx` support matching | Pending, canceled, ambiguous and late-finish cases |
| Native evidence | External browser, resume, network interruption and verification on approved Android and iOS builds | QR or hosted browser, return to the original bill and verification on approved Android and iOS builds |
| Finance | Redacted provider transaction and matching merchant deposit, including fees or adjustments | Redacted provider transaction and matching merchant deposit, including fees or adjustments |

Use a fresh test outlet with test-only credentials. Start with one approved synthetic NPR amount, then verify successful, canceled, expired, pending, malformed and duplicate-return scenarios. Confirm that the receipt agrees with the expected and paid amounts, only one tender was confirmed, and the provider deposit reconciles separately. Redact secrets, raw returns and customer identifiers. Keep the evidence in the merchant's approved system.

For local automated checks, run `npm run test:unit` and the disposable database runner for `test:counter test:tenant test:security test:contract test:web`. The suite uses provider fixtures. Local results and gaps are in [PAY-002 evidence](../audit/implementation/pay-002.md).
