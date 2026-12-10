import { AppError } from "@/error/app.error";

const errors = {
  KHALTI_AMOUNT_TOO_LOW: [400, "Khalti requires at least NPR 10.00. Choose another payment method for a smaller amount."],
  PAYMENT_REVIEW_REQUIRED: [409, "The provider reference is unavailable. Keep the amount reserved and refer this payment for review."],
  PAYMENT_REVIEW_NOT_FOUND: [404, "Payment review not found at this outlet."],
  PAYMENT_EVIDENCE_REQUIRED: [409, "Authoritative provider evidence is required."],
  PAYMENT_ALREADY_RESOLVED: [409, "This payment has already been resolved."],
  PAYMENT_REVIEW_CHANGED: [409, "The payment review changed. Refresh it before applying an action."],
  CHECKOUT_EXPIRED: [409, "This checkout link expired. Verify the payment before starting a new tender."],
  CHECKOUT_LINK_UNAVAILABLE: [404, "This payment link has expired or is no longer available. Ask the cashier for a fresh link."],
  CHECKOUT_REVIEW_REQUIRED: [409, "Checkout already started or requires reconciliation; do not pay again."],
  INVALID_CHECKOUT: [502, "Provider did not return a checkout reference."],
  PAYMENT_REFERENCE_EXISTS: [409, "This payment reference is already recorded at this outlet."],
  PAYMENT_KEY_UNAVAILABLE: [503, "Payment encryption is not configured."],
  PAYMENT_CREDENTIAL_INVALID: [503, "Merchant credentials cannot be decrypted."],
  PAYMENT_CREDENTIAL_MIGRATION_REQUIRED: [503, "Merchant credentials must be saved again securely."],
  GATEWAY_SECRET_REQUIRED: [400, "Enter the merchant secret when creating a profile or changing its merchant or environment."],
} as const;

export class PaymentError extends AppError {
  constructor(code: keyof typeof errors) {
    const [status, title] = errors[code];
    super(status, code, title);
  }
}
