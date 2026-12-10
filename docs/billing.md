# Payments and billing

The local web workspace supports counter and dine-in bills, item-quantity splits, supervisor adjustments, multiple tenders, issued receipts, per-tender refunds, and deposit reconciliation. Money is stored as integer NPR paisa. Each order, bill, tender, refund, settlement, and fiscal document uses an immutable slug. Existing quick-cash receipts and Flutter cash checkout use the same outlet and drawer balances.

## Run a split bill locally

1. Sign in as `owner@gmail.com` or `cashier@gmail.com` with the local demo password `password`. Open **Outlets → Patan → Cash counter**. Add two espressos and choose **Split bill or add other payment**. For dine-in, open **Dining floor** and select **Billing** on the round.
2. Choose **Add bill** and assign one espresso to each bill. The owner or a supervisor with the required permissions can enter a fixed discount or service charge and its reason. Cafe Pos distributes those amounts proportionally in paisa and assigns rounding residue once. A bill plan assigns every order quantity once and uses the existing order's preparation tickets.
3. In **Billing**, pick a bill and select **Add payment**. Apply cash or record a completed card-terminal or bank transfer using its external transaction reference. Repeat for the remaining balance as needed. A drawer receives only the cash portion, net of change. A pending payment reserves its amount until confirmed or cancelled by the provider.
4. Use **Issue receipt** after every tender is confirmed. Each split bill gets its own receipt, and a dine-in round remains open until every receipt is issued. The old **Review cash sale** workflow still issues a single receipt when all payment is cash.

On Flutter, choose **Open bill for other payment** at the cash counter. Use **Billing** from a dining round or dispatched booking to create one bill or split by item. Flutter records local tenders, issues receipts, and verifies pending gateway attempts. Choose **Continue in web billing** for a direct link to the pending order and complete hosted checkout in the browser.

## Refunds and reconciliation

Open **Receipts and drawers** as an owner or shift manager. Find the receipt and use **Refund**. Select the original tender and a partial or full amount. Cash refunds use an open drawer for the current outlet and business date. For a card, bank, or eSewa refund, first complete it through the external system, then record the external refund reference. Cafe Pos caps refunds at each tender's remaining amount and preserves the original receipt.

Finance uses **Settlements** to select verified electronic payments and any associated refund entries that appear on the same deposit statement. Enter the actual date, deposit reference, fees, and net deposited. The system checks that payments minus refunds and fees match the deposited amount. Each ledger entry can belong to one reconciliation. Deposits use one payment method and outlet per batch. This workflow records the bank or provider statement and does not move funds. **Sales reports** shows cash collections for one outlet. **Outlet summary** includes confirmed electronic collections and deposits for all assigned outlets.

## Online payment providers

Use **Outlet details → Payment gateways** to see providers with an implemented adapter. The local API offers eSewa and Khalti. Configure sandbox merchant credentials for the outlet and complete provider-side acceptance tests before using live credentials.

### eSewa

The eSewa ePay adapter generates the signed hosted-payment form and verifies the transaction on the server. A browser return never marks a tender paid. Cashiers use **Verify status** after the customer returns. Cafe Pos confirms a tender only when eSewa's status, amount, product code, transaction slug, and reference match. Uncertain statuses remain pending for reconciliation. [Official eSewa ePay integration](https://developer.esewa.com.np/pages/Epay)

1. Select a bill and choose **Add payment → eSewa**. Keep the full available balance or enter the desired split amount in NPR.
2. Click **Generate payment QR**. The cashier sees a QR code and the amount reserved for this tender. The customer scans it with their phone camera to open a checkout page and continue to eSewa.
3. Click **Verify status** on the tender after the customer pays. Issue the receipt after all payments are confirmed.

The payment link expires after ten minutes. Generating a fresh QR for the same pending tender keeps its original amount and reference. To scan from another device, `PUBLIC_ORIGIN` must point to a Cafe Pos web origin that the device can reach. An address on `localhost` works on the machine running the demo.

Configure a separate merchant profile per outlet through **Payment gateways**. Shared eSewa environment credentials are no longer a fallback. `PAYMENT_ENCRYPTION_KEY` is a server-side 32-byte base64url key, separate from `AUTH_TOKEN_SECRET`; `PUBLIC_ORIGIN` must be HTTPS for live checkout. Never send either key or unmasked merchant secrets to web or mobile clients. Migrate legacy plaintext credentials before enabling payments.

### Khalti and other providers

Khalti uses hosted checkout and server lookup. The current adapter registry includes eSewa and Khalti only. Fonepay and NEPALPAY adapters are disabled placeholders until approved merchant API contracts are obtained and tested. Restaurant-owned merchant accounts receive customer payments; SaaS subscription billing is a separate future concern. See [merchant payment integration](payments/architecture.md).

The local integration tests verify the signature, pending and mismatched results, and a successful server lookup using a provider fixture. A live merchant test and automatic provider refunds require merchant-side access. Card and bank transfer support currently records payments completed externally. Direct card-terminal processing requires the outlet's acquirer or terminal integration.

## Nepal fiscal documents

New fiscal documents and CBMS submission are paused until taxpayer-approved policy and persisted financial snapshots are available. Authorized staff can continue viewing and exporting stored fiscal documents. See the [FIN-002 implementation record](audit/implementation/fin-002.md).

Open **Fiscal documents → Preview** in the web workspace, or choose **Preview invoice and receipt** in Flutter. The preview shows the fiscal document and its source receipt in separate tabs. Use the A4 PDF for sharing or the 80 mm PDF for a thermal printer. Flutter opens the system print or share sheet. Both apps use the same authenticated PDF endpoint. A partial refund appears at its own amount on the credit note, with the original invoice and receipt available for reference. The QR encodes a Cafe Pos document reference and contains no payment or taxpayer credentials.

Tax-enabled operations require approved configuration. Existing totals are preserved in paisa. Tax reports or fiscal records must not infer a historical tax split from current outlet settings.

## API

Routes below begin with `/api/v2/outlets/{outletSlug}/billing`. [OpenAPI](api/openapi.json) marks implemented billing routes with `x-billing`. Staff writes require the session cookie, allowed origin, `X-CSRF-Token`, and `Idempotency-Key`.

| Method and route | Purpose |
| --- | --- |
| `GET /methods` | Returns the outlet's eSewa mode or null. |
| `GET /orders/{orderSlug}` | Returns immutable order lines, amounts and the associated bills. |
| `POST /orders/{orderSlug}/bills` | Creates bills for an existing order using line slugs and quantities. |
| `POST /counter-orders` | Prices a new cart and creates its order, prep tickets, and bill plan. Groups use a zero-based cart item position and quantity. |
| `GET /bills`, `GET /bills/{billSlug}` | Lists and reads bills with confirmed, pending, and available amounts. |
| `POST /bills/{billSlug}/tenders` | Posts or reserves a tender against the bill's current version. |
| `GET /tenders/{tenderSlug}/esewa-form`, `POST /tenders/{tenderSlug}/verify` | Creates a signed form from a pending attempt and verifies status server-side. |
| `POST /bills/{billSlug}/receipt` | Issues or returns a stable receipt for a confirmed bill. |
| `POST /receipts/{receiptSlug}/refunds` | Records a partial or full refund for one original tender. |
| `GET /settlements/unmatched`, `GET/POST /settlements` | Lists and reconciles candidate entries against a deposit statement. |
| `POST /fiscal/{fiscalSlug}/submit` | Returns 409 while fiscal submission is paused. |
| `GET /fiscal/{fiscalSlug}` | Returns the saved fiscal fields, linked receipt, and recorded CBMS status to staff with both fiscal and receipt access. |
| `GET /fiscal/{fiscalSlug}/pdf?format=thermal\|a4` | Exports the stored tax invoice or credit note as a PDF. |
