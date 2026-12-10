# NEPALPAY QR

NEPALPAY QR remains **disabled (`GATEWAY_NOT_QUALIFIED`)** for new checkout until authorized NCHL/acquirer API specifications, sandbox credentials, and certification evidence are obtained.

- **Official References:**
  - https://nchl.com.np/nepalpay-qr/
  - https://doc.connectips.com/docs_nepalpay_qr/NepalPAY-QR/Merchant-QR-generation/introduction
  - https://doc.connectips.com/docs_npiqrgt/NepalPAY-QR/QR-Merchant-Bulk-Enrollment/payment_confirmation_api
- **Adapter Scaffold:** `backend/src/modules/payments/gateways/nepalpay/nepalpay.adapter.ts` (declares `dynamicQr: true`, `notifications: true`, `settlementReconciliation: true` and fails closed with `501 GATEWAY_NOT_QUALIFIED`).
- **Registry Status:** Not registered in `gateway.registry.ts`; never confuse NEPALPAY QR with connectIPS web checkout.
