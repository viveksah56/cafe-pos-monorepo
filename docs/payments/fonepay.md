# Fonepay

Fonepay remains **disabled (`GATEWAY_NOT_QUALIFIED`)** for new checkout until authorized merchant API specifications, sandbox credentials, and certification evidence are obtained.

- **Official Reference:** https://fonepay.com/business
- **Adapter Scaffold:** `backend/src/modules/payments/gateways/fonepay/fonepay.adapter.ts` (declares `dynamicQr: true`, `notifications: true`, `settlementReconciliation: true` and fails closed with `501 GATEWAY_NOT_QUALIFIED`).
- **Registry Status:** Not registered in `gateway.registry.ts` (`supportedGatewayProviders()`); historical records retain the `fonepay` payment method identifier.
