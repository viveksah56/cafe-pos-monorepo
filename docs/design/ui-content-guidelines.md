# Cafe POS — UI Content Guidelines (UI-003)

## 1. Core Principles

- **Write for restaurant staff, not developers.** Cashiers, waiters, kitchen staff, managers, and business owners should understand every label on first read.
- **Keep labels short and action-oriented.** Prefer 1–3 words on buttons and navigation items (`Add round`, `Take cash`, `Complete bill`, `Send to kitchen`).
- **Never expose raw technical internals.** Do not show Prisma errors, stack traces, or raw uppercase error codes (`INSUFFICIENT_STOCK`, `ORDER_VERSION_CONFLICT`, `PAYMENT_REQUIRES_REVIEW`) in the UI.
- **Preserve financial truth.** Never simplify an uncertain or pending payment (`requires_review`) into a confirmed success or failure. Use clear neutral guidance (`We couldn't confirm this payment yet. Check its status before trying again.`).
- **Preserve official/fiscal terms where legally required.** Fiscal invoices and CBMS/IRD documents keep legally required terminology.

---

## 2. Standard Button Labels

- **Orders & Floor:** `New order`, `Add item`, `Add round`, `Send to kitchen`, `Take order`, `Seat party`, `Mark available`
- **Billing & Payments:** `Create bill`, `Split bill`, `Complete bill`, `Pay cash & receipt`, `Pay online · eSewa`, `Pay online · Khalti`, `Check payment`, `Print receipt`, `Refund payment`
- **Register & Stock:** `Open register`, `Close register`, `Add stock`, `Adjust stock`, `Add staff`
- **General:** `Save changes`, `Cancel`, `Try again`, `View details`

Avoid generic/developer labels such as `Execute`, `Initialize`, `Submit Mutation`, `Process Request`, or `Perform Operation`.

---

## 3. Friendly Error Mapping

`frontend/src/lib/api.ts` (`errorMessage`) maps internal `ApiError.code` values to user-friendly strings from `frontend/src/locales/en/common.json` while keeping the raw code in `ApiError.code` for diagnostics:

- `INSUFFICIENT_STOCK` → `Not enough stock available.`
- `REGISTER_NOT_OPEN` → `Open your cash register before accepting cash payments.`
- `PAYMENT_REQUIRES_REVIEW` → `We couldn't confirm this payment yet. Check its status before trying again.`
- `ORDER_VERSION_CONFLICT` → `This order has changed. Refresh to see the latest details.`
- `TENANT_ACCESS_DENIED` → `You don't have access to this business.`
- `SUBSCRIPTION_LIMIT_EXCEEDED` → `You've reached your plan's limit.`
- `NETWORK_ERROR` → `Couldn't connect. Check your internet connection and try again.`
