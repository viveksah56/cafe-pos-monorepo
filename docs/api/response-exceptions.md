# Response exceptions

- Fiscal PDF download at `GET /outlets/{outletSlug}/billing/fiscal/{fiscalSlug}/pdf` uses its PDF content and attachment headers.
- Sales and outlet summary routes with `export=csv` return CSV attachments.
- Device revocation, staff invitation revocation, logout, logout-all, password change, and password reset keep their existing empty 204 responses.
- HEAD and 304 responses are bodyless. Downloads can still return standard JSON on failure.
- Provider-network calls, eSewa hosted form submission and browser checkout pages retain their own formats. The Cafe POS API that supplies checkout fields returns JSON and uses the envelope.
- Readiness and liveness use the standard envelope. The Compose probe checks only the HTTP status.
- Any future streaming, redirect, or externally specified webhook response should keep its protocol format.
