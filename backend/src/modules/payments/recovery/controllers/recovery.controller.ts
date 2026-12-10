import type { Request, Response } from "express";
import { prisma } from "@/infrastructure/database/client";
import { readCommandResult } from "@/infrastructure/database/idempotent-command";
import { requireOrigin } from "@/modules/access-control/services/auth-policy";
import { verifyCsrf } from "@/modules/auth/services/session.service";
import { outletCommandScope, outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";
import { applyGatewayVerification, handleDuplicateVerification, lookupGatewayTender } from "@/modules/payments/tenders/services/verification.service";
import { respond } from "@/shared/http/api-response";
import { pageQuery, pageResult } from "@/shared/http/pagination";
import { idempotencySchema, parseInput } from "@/shared/validation/input";
import { escalationInput, releaseUnissuedInput, verifyReviewInput } from "../schema/recovery.schemas.js";
import { escalatePaymentReview, listPaymentReviews, paymentReviewDetails, releaseUnissuedPayment, reviewTender } from "../services/recovery.service.js";

export async function listReviews(req: Request, res: Response) {
  const { actor, outletSlug } = await outletRead(req, "payment.review");
  const scope = ["payment-reviews", actor.businessSlug, outletSlug].join(":");
  const { limit, after } = pageQuery(req.query, scope);
  const rows = await listPaymentReviews(actor.businessSlug, outletSlug, after, limit);
  respond.success(res, pageResult(rows, limit, scope));
}

export async function readReview(req: Request, res: Response) {
  const { actor, outletSlug } = await outletRead(req, "payment.review");
  const slug = outletParam(req, "tenderSlug");
  const data = await paymentReviewDetails(actor.businessSlug, outletSlug, slug);
  respond.success(res, {
    data,
    ...(data.paymentStatus === "requires_review" ? {
      code: "PAYMENT_REQUIRES_REVIEW", message: "The amount remains reserved for payment review.",
    } : {}),
  });
}

export async function verifyReview(req: Request, res: Response) {
  requireOrigin(req);
  const { actor, outletSlug } = await outletRead(req, "payment.reconcile");
  verifyCsrf(req.get("X-CSRF-Token"), actor.csrfToken);
  parseInput(verifyReviewInput, req.body);
  const slug = outletParam(req, "tenderSlug");
  const key = parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");
  const operation = "payment.review.verify";
  const input = { slug };
  const replay = await readCommandResult<Awaited<ReturnType<typeof applyGatewayVerification>>>(
    prisma, outletCommandScope(actor, outletSlug), operation, key, input,
  );
  if (replay !== undefined) {
    respond.success(res, { data: replay });
    return;
  }

  await reviewTender(prisma, actor.businessSlug, outletSlug, slug);
  const context = { actor, req };
  const lookup = await lookupGatewayTender(outletSlug, slug, context);
  try {
    const data = await outletWrite(req, "payment.reconcile", operation, input, (db, operator, outlet) =>
      applyGatewayVerification(db, { actor: operator, req }, outlet, slug, lookup));
    respond.success(res, { data });
  } catch (error) {
    await handleDuplicateVerification(error, lookup, context);
  }
}

export async function escalateReview(req: Request, res: Response) {
  const slug = outletParam(req, "tenderSlug");
  const input = parseInput(escalationInput, req.body);
  const data = await outletWrite(req, "payment.reconcile", "payment.review.escalate", { slug, input }, (db, actor, outletSlug) =>
    escalatePaymentReview(db, { actor, req }, outletSlug, slug, input.expectedVersion, input.caseReference));
  respond.success(res, { data, code: "PAYMENT_REVIEW_ESCALATED" });
}

export async function resolveReview(req: Request, res: Response) {
  const slug = outletParam(req, "tenderSlug");
  const input = parseInput(releaseUnissuedInput, req.body);
  const data = await outletWrite(req, "payment.reconcile", "payment.review.resolve_unissued", { slug, input }, (db, actor, outletSlug) =>
    releaseUnissuedPayment(db, { actor, req }, outletSlug, slug, input.expectedVersion));
  respond.success(res, { data, code: "PAYMENT_REVIEW_RESOLVED" });
}
