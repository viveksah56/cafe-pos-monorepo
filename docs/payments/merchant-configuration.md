# Merchant gateway configuration

Open Payment gateways for the intended outlet with an authorized staff account. Viewing requires `outlet.settings.view`. Saving requires `outlet.settings.manage`, the outlet scope, a session, CSRF and an idempotency key.

| Field | Khalti | eSewa |
| --- | --- | --- |
| Merchant ID | Outlet's approved merchant profile identifier. The merchant key authenticates the Khalti API. | Provider-issued ePay product code used in signing and status lookup. |
| Secret | Key from the merchant dashboard for the selected environment. | Signing secret issued for the selected product code and environment. |
| Mode | Sandbox or live | Sandbox or live |

Secrets are write-only and encrypted with outlet, provider, mode and merchant identity as authenticated context. The API returns a credential revision and a local status of `disabled`, `locally_configured` or `blocked`. Local configuration status reflects stored credentials and deployment rules. Provider approval and endpoint acceptance require sandbox qualification.

Leave the secret blank to retain the same configuration. An actual replacement or a merchant or mode change advances the credential revision. Existing profiles start at revision 1. Pending attempts prevent replacing or disabling the active profile. SaaS subscription billing uses a separate configuration.

The production deployment requires both `ENABLE_MERCHANT_PAYMENTS=true` and an explicitly populated `QUALIFIED_LIVE_PAYMENT_PROVIDERS` for individually approved live providers. The production allowlist defaults to empty. Production rejects sandbox profiles and the shared eSewa test product code. Use an isolated HTTPS staging deployment for sandbox qualification.

See [credential storage](credential-security.md), [Khalti](khalti.md) and [eSewa](esewa.md).
