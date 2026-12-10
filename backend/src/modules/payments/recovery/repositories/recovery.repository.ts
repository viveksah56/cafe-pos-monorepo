import type { Request } from "express";
import type { billing_tenders, Prisma } from "@/prisma/generated/client";
import { prisma } from "@/infrastructure/database/client";
import { serializableTransaction, type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { reviewEventKind, type ReviewReason } from "../types/recovery.types.js";

export type ReviewContext = { actor: StaffSession; req?: Request };

export function recordReviewEvent(
  db: DatabaseTransaction,
  context: ReviewContext,
  outletSlug: string,
  slug: string,
  action: string,
  metadata: Prisma.InputJsonObject = {},
) {
  return recordAudit(db, {
    ...staffAuditActor(context.actor),
    req: context.req,
    action,
    outcome: action === "payment.duplicate_prevented" ? "denied" : "success",
    outletSlug,
    targetKind: reviewEventKind,
    targetSlug: slug,
    metadata,
  });
}

export async function flagReview(attempt: billing_tenders, context: ReviewContext, reason: ReviewReason, attemptedLookup = false) {
  await serializableTransaction(async db => {
    const updated = await db.billing_tenders.updateMany({
      where: {
        slug: attempt.slug, outlet_slug: attempt.outlet_slug, status: "pending",
        checkout_state: attempt.checkout_state,
        checkout_reference: attempt.checkout_reference,
        outlets: { business_slug: context.actor.businessSlug },
      },
      data: {
        checkout_state: "review", review_reason: reason,
        ...(attemptedLookup ? { last_verified_at: new Date() } : {}),
        recovery_version: { increment: 1 },
      },
    });
    if (!updated.count) return;
    const metadata = { state: "requires_review", reason };
    await recordReviewEvent(db, context, attempt.outlet_slug, attempt.slug,
      reason === "DUPLICATE_PROVIDER_REFERENCE" ? "payment.duplicate_prevented" : "payment.outcome_uncertain", metadata);
    if (attempt.checkout_state !== "review") {
      await recordReviewEvent(db, context, attempt.outlet_slug, attempt.slug, "payment.review_created", metadata);
    }
  });
}

export function listReviewTenders(businessSlug: string, outletSlug: string, after: string | undefined, limit: number) {
  return prisma.billing_tenders.findMany({
    where: {
      outlet_slug: outletSlug, status: "pending", method: { in: ["khalti", "esewa"] },
      ...(after ? { slug: { gt: after } } : {}),
      outlets: { business_slug: businessSlug }, bills: { orders: { outlet_slug: outletSlug } },
    },
    orderBy: { slug: "asc" },
    take: limit + 1,
  });
}

export function reviewHistory(businessSlug: string, outletSlug: string, slug: string) {
  return prisma.audit_logs.findMany({
    where: { business_slug: businessSlug, outlet_slug: outletSlug, target_kind: reviewEventKind, target_slug: slug },
    orderBy: [{ created_at: "desc" }, { slug: "desc" }],
    take: 100,
    select: { slug: true, action: true, created_at: true, actor_user_slug: true, metadata: true },
  });
}
