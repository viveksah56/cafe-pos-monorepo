# Merchant-owned payments

Current implementation uses outlet-scoped configuration in `outlet_payment_gateways`. The backend encrypts merchant secrets, resolves only the selected outlet's profile, and verifies provider results before confirming tenders. Do not mix restaurant payments with platform subscription revenue.

| Provider | Current status |
|---|---|
| eSewa | Hosted signed form and server lookup adapter included |
| Khalti | Hosted checkout and server lookup adapter included |
| Fonepay | Reserved method, disabled for checkout |
| NEPALPAY | Reserved method, disabled for checkout |

Configure the backend encryption key and run the legacy credential migration with the application stopped after backing up the database and resolving pending legacy payments. Merchant credentials must never be committed. Use sandbox credentials and separate live environments; live onboarding requires provider approval.

Paths: `backend/src/modules/payments/{merchant-config,credentials,checkout,tenders,recovery,settlements,gateways}`; `frontend/src/features/payments` and `app/lib/features/payments`. The existing billing API URLs are retained. React and Flutter use feature-level payment services for selecting the correct checkout operation.

The automated suites cover amount mismatch, duplicate initiation and verification, cross-tenant access and protection of pending credentials. Approved provider accounts are required to verify production network behavior. The [payment recovery queue](payment-recovery.md) supports provider-backed resolution. Cases without an authoritative lookup stay reserved pending the [provider reconciliation process](reconciliation.md). See [billing](../billing.md).
