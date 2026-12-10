import type { billing_tenders } from "@/prisma/generated/client";

export const checkoutClaimMs = 30_000;
export const reviewEventKind = "payment_attempt";

export const reviewReasons = [
  "INITIATION_INTERRUPTED", "INITIATION_UNKNOWN", "PROVIDER_TIMEOUT",
  "PROVIDER_UNAVAILABLE", "PROVIDER_DETAILS_MISMATCH", "MISSING_PROVIDER_REFERENCE",
  "CHECKOUT_EXPIRED", "PROVIDER_NOT_FOUND", "DUPLICATE_PROVIDER_REFERENCE",
  "PROVIDER_STATUS_UNCERTAIN",
] as const;

export type ReviewReason = typeof reviewReasons[number];
type TenderState = Pick<billing_tenders, "status" | "checkout_state" | "checkout_started_at" | "checkout_expires_at" | "review_reason">;

export function reviewReason(tender: TenderState, now = Date.now()): string | null {
  if (tender.status !== "pending") return null;
  if (tender.review_reason) return tender.review_reason;
  if (tender.checkout_state === "review") return "INITIATION_UNKNOWN";
  if (tender.checkout_state === "initiating" &&
      (!tender.checkout_started_at || tender.checkout_started_at.getTime() <= now - checkoutClaimMs)) return "INITIATION_INTERRUPTED";
  if (tender.checkout_expires_at && tender.checkout_expires_at.getTime() <= now) return "CHECKOUT_EXPIRED";
  return null;
}

export function paymentState(tender: TenderState) {
  if (tender.status === "confirmed") return "verified_success";
  if (tender.status === "failed") return "verified_failed";
  if (reviewReason(tender)) return "requires_review";
  return tender.checkout_state === "ready" ? "pending" : tender.checkout_state === "initiating" ? "initiating" : "created";
}
