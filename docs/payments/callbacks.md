# Provider browser returns

Both adapters currently use the same Cafe POS `/payment-return` page. The browser drops externally supplied query parameters and fragments and displays directions to ask staff to check Billing. The page is available without a staff session. Replaying it has no ledger effect.

Khalti documents a GET return with identifiers and a status hint. The authoritative lookup uses the persisted `pidx` and the outlet merchant key. eSewa documents a Base64-encoded, signed success payload. The current page does not ingest it. Confirm the merchant's exact transport and signed-return contract before adding ingestion. A signed response and an independent status lookup serve different purposes. [Khalti return and lookup](https://docs.khalti.com/khalti-epayment/#payment-success-callback) · [eSewa ePay](https://developer.esewa.com.np/pages/Epay)

Flutter opens hosted Khalti checkout in the external browser. On return to the app, staff can request verification for the same outlet and tender, with an explicit confirmation. For an eSewa QR paid from another device, the cashier checks the original bill. Native links and provider application handoff require signed-device qualification.
