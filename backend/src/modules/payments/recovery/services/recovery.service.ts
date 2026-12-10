import { prisma } from "@/infrastructure/database/client";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { billing_tenders } from "@/prisma/generated/client";
import { PaymentError } from "@/modules/payments/services/payment.errors";
import { findTender } from "@/modules/payments/tenders/repositories/tenders.repository";
import { listReviewTenders, recordReviewEvent, reviewHistory, type ReviewContext } from "../repositories/recovery.repository.js";
import { paymentState, reviewReason } from "../types/recovery.types.js";

function canReleaseUnissued(attempt: billing_tenders) {
  return attempt.status === "pending" && Boolean(attempt.merchant_scope)
    && attempt.checkout_state === null && !attempt.reference && !attempt.checkout_reference
    && !attempt.checkout_started_at && !attempt.review_reason;
}

export function reviewData(attempt: billing_tenders) {
  return {
    slug: attempt.slug,
    billSlug: attempt.bill_slug,
    provider: attempt.method,
    amountMinor: attempt.amount_paisa,
    currency: attempt.payment_currency,
    paymentStatus: paymentState(attempt),
    reviewReason: reviewReason(attempt),
    providerReference: attempt.checkout_reference ?? attempt.reference,
    verifiedReference: attempt.verified_reference ?? (attempt.status === "confirmed" ? attempt.reference : null),
    createdAt: attempt.created_at.toISOString(),
    lastVerifiedAt: attempt.last_verified_at?.toISOString() ?? null,
    version: attempt.recovery_version,
    canVerify: attempt.status === "pending" &&
      ((attempt.method === "esewa" && attempt.checkout_state !== null) || Boolean(attempt.checkout_reference ?? attempt.reference)),
    canReleaseUnissued: canReleaseUnissued(attempt),
  };
}

export async function reviewTender(db: DatabaseTransaction, businessSlug: string, outletSlug: string, slug: string) {
  const tender = await findTender(db, outletSlug, slug, businessSlug);
  if (!tender || (tender.method !== "khalti" && tender.method !== "esewa")) throw new PaymentError("PAYMENT_REVIEW_NOT_FOUND");
  return tender;
}

export async function listPaymentReviews(businessSlug: string, outletSlug: string, after: string | undefined, limit: number) {
  return (await listReviewTenders(businessSlug, outletSlug, after, limit)).map(reviewData);
}

export async function paymentReviewDetails(businessSlug: string, outletSlug: string, slug: string) {
  const tender = await reviewTender(prisma, businessSlug, outletSlug, slug);
  const events = await reviewHistory(businessSlug, outletSlug, slug);
  return {
    ...reviewData(tender),
    history: events.map(event => ({
      slug: event.slug, action: event.action, at: event.created_at.toISOString(),
      actorSlug: event.actor_user_slug, details: event.metadata,
    })),
  };
}

async function editableReview(db: DatabaseTransaction, context: ReviewContext, outletSlug: string, slug: string, version: number) {
  const tender = await reviewTender(db, context.actor.businessSlug, outletSlug, slug);
  if (tender.status !== "pending") throw new PaymentError("PAYMENT_ALREADY_RESOLVED");
  if (tender.recovery_version !== version) throw new PaymentError("PAYMENT_REVIEW_CHANGED");
  return tender;
}

export async function escalatePaymentReview(
  db: DatabaseTransaction, context: ReviewContext, outletSlug: string, slug: string, version: number, caseReference?: string,
) {
  const tender = await editableReview(db, context, outletSlug, slug, version);
  const reason = reviewReason(tender);
  await db.billing_tenders.update({
    where: { slug, outlet_slug: outletSlug },
    data: {
      ...(reason ? { checkout_state: "review", review_reason: reason } : {}),
      recovery_version: { increment: 1 },
    },
  });
  if (reason && !tender.review_reason) {
    await recordReviewEvent(db, context, outletSlug, slug, "payment.review_created", { state: "requires_review", reason });
  }
  await recordReviewEvent(db, context, outletSlug, slug, "payment.review_escalated", {
    state: paymentState(tender), ...(caseReference ? { caseReference } : {}),
  });
  return { slug, version: version + 1 };
}

export async function releaseUnissuedPayment(
  db: DatabaseTransaction, context: ReviewContext, outletSlug: string, slug: string, version: number,
) {
  const tender = await editableReview(db, context, outletSlug, slug, version);
  if (!canReleaseUnissued(tender)) throw new PaymentError("PAYMENT_EVIDENCE_REQUIRED");
  const released = await db.billing_tenders.updateMany({
    where: { slug, outlet_slug: outletSlug, recovery_version: version, status: "pending", checkout_state: null },
    data: { status: "failed", recovery_version: { increment: 1 } },
  });
  if (!released.count) throw new PaymentError("PAYMENT_REVIEW_CHANGED");
  await db.bills.update({ where: { slug: tender.bill_slug, orders: { outlet_slug: outletSlug } }, data: { version: { increment: 1 } } });
  await recordReviewEvent(db, context, outletSlug, slug, "payment.review_resolved", {
    previousState: "created", state: "verified_failed", evidence: "unissued_checkout",
  });
  return { slug, billSlug: tender.bill_slug, paymentStatus: "verified_failed" };
}
