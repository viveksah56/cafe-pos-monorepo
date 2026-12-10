# Merchant credential storage

The server encrypts a merchant credential with AES-256-GCM and a random nonce. Authenticated data binds the ciphertext to the outlet, provider, mode and merchant identifier. The master key comes from `PAYMENT_ENCRYPTION_KEY` and remains outside PostgreSQL.

Read/list responses expose only merchant identifiers, mode, enabled state, timestamps and supported providers. Backend idempotency persists a keyed digest of a secret input in place of the plaintext. The React and Flutter configuration forms use write-only password fields.

Existing plaintext values must be re-saved or migrated with the reviewed server-side utility. Complete pending provider tenders before changing credentials, changing mode or disabling the gateway. The pending-tender protection preserves the same verification profile through checkout.
