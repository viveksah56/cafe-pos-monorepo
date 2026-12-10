# External Payment Return Workflow

`PaymentReturnService` (`app/lib/features/payments/data/payment_return_service.dart`) and `PaymentReturnPage` (`app/lib/features/payments/presentation/payment_return_page.dart`) coordinate Khalti and eSewa returns:

1. Validates the incoming return link via `DeepLinkValidator`.
2. Rejects cross-outlet or unauthorized outlet slugs (`PAYMENT_RETURN_INVALID`).
3. Calls `POST /api/v2/outlets/:outletSlug/billing/tenders/:tenderSlug/verify` on the backend.
4. Unlocks receipt viewing/printing **only** when the backend confirms `confirmed` / `verified_success`.
5. Never initiates replacement payments automatically on `pending`, `requires_review`, or `failed` outcomes.
