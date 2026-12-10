# Gateway Capabilities

`PaymentGatewayAdapter.capabilities` (`backend/src/modules/payments/gateways/gateway.types.ts`) declares per-provider support for:

- `dynamicQr`
- `refunds`
- `cancellation`
- `notifications`
- `settlementReconciliation`

Unqualified providers (`fonepay`, `nepalpay`) remain excluded from `supportedGatewayProviders()` in `gateway.registry.ts` until sandbox qualification and certification succeed.
