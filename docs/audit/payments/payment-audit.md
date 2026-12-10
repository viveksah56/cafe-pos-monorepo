# Payment readiness and reconciliation

| Method | Source chain and status |
| --- | --- |
| Cash | COMPLETE_VERIFIED for local sale, drawer and receipt via orders/sales.service.ts, cash-register and billing tenders. |
| Card terminal and bank transfer | Manual externally authorized tender/reference recording in payments/tenders/tenders.schemas.ts and tenders.service.ts. No terminal processor API or dedicated verified manual QR protocol. |
| eSewa | PARTIAL. gateways/esewa/esewa.adapter.ts signs the hosted form. Verification checks merchant code, reference and amount. checkout-link.ts supplies a short-lived Cafe POS QR link. React and Flutter connect to checkout. Tested with stubs. |
| Khalti | PARTIAL. gateways/khalti/khalti.adapter.ts initiates and looks up the hosted payment. checkout.service.ts protects duplicate initiation and stores PIDX and expiry. Both clients open hosted links. Stubs exercised status, amount and concurrency. |
| Fonepay | EXTERNAL_BLOCKER. Gateway registry has no adapter. Provider advertises merchant onboarding and dynamic QR. A project-authorized contract and test access are absent. |
| NEPALPAY QR | EXTERNAL_BLOCKER. Gateway registry has no adapter. NCHL describes merchant/acquirer and dynamic QR capabilities. Obtain the relevant authorized contract. |
| Stripe | Reserved enumeration only. No active merchant or SaaS adapter. |

credentials/credential.crypto.ts uses authenticated AES-256-GCM binding the outlet/provider/mode/merchant. merchant-config/merchant-config.service.ts prevents relevant edits with pending tenders. No online master-key versioning workflow was found. Staff explicitly verify status. Browser callbacks are informational. Ambiguous Khalti initiation can enter review without a usable reference, and no durable recovery worker or operator console resolves that case automatically. Settlements group manually reconciled deposit entries. Noncash refund handling records an external reference.

Provider references reviewed. The eSewa page was client-rendered in the current fetch, so signature and status findings rely on source and tests rather than a full fresh contract reading. [eSewa ePay](https://developer.esewa.com.np/pages/Epay) · [Khalti Web Checkout](https://docs.khalti.com/khalti-epayment/) · [Fonepay Business](https://fonepay.com/business) · [NCHL NEPALPAY QR](https://nchl.com.np/nepalpay-qr/)
