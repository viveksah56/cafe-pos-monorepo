# Dynamic QR Gateway Architecture

`GatewayCheckoutPayload` (`backend/src/modules/payments/gateways/gateway.types.ts`) supports `kind: "dynamic_qr"` (`qrPayload`, `reference`, `expiresAt`) alongside `form` (eSewa) and `redirect` (Khalti).

- **Frontend:** `DynamicQrDialog` (`frontend/src/features/payments/components/dynamic-qr-dialog.tsx`) renders backend-issued `qrPayload`, displays exact NPR amounts and countdowns, and requires explicit backend verification.
- **Flutter:** `DynamicQrDialog` (`app/lib/features/payments/presentation/widgets/dynamic_qr_dialog.dart`) renders `CafeQrBox` and delegates verification to `CafeApi`.
- **Security:** Client apps never generate arbitrary payment QR payloads or confirm payment without server-side verification.
