import { prisma } from "@/infrastructure/database/client";
import { AppError } from "@/error/app.error";
import { Problem } from "@/error/index";
import { isPrismaError } from "@/error/prisma.error";
import { businessDate } from "@/shared/date/business-date";
import { saleCurrency } from "@/shared/money/currency";
import { readOutlet } from "@/modules/outlets/repositories/outlet-context.repository";
import { assertAttemptGatewayConfig, getGatewayAdapter, merchantPaymentScope } from "@/modules/payments/gateways/gateway.registry";
import { isGatewayProvider } from "@/modules/payments/gateways/gateway.types";
import { serializableTransaction, type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { findTender } from "@/modules/payments/tenders/repositories/tenders.repository";
import { flagReview, recordReviewEvent, type ReviewContext } from "@/modules/payments/recovery/repositories/recovery.repository";
import { paymentState, reviewReason, type ReviewReason } from "@/modules/payments/recovery/types/recovery.types";
import { billSummary, getBill } from "@/modules/billing/bills/services/bills.service";
import { PaymentError } from "@/modules/payments/services/payment.errors";

function lookupFailureReason(error: unknown): ReviewReason {
  if (error instanceof AppError) {
    if (error.code === "PAYMENT_PROVIDER_TIMEOUT") return "PROVIDER_TIMEOUT";
    if (error.code.endsWith("_STATUS_MISMATCH")) return "PROVIDER_DETAILS_MISMATCH";
  }
  return "PROVIDER_UNAVAILABLE";
}

export async function lookupGatewayTender(outletSlug: string, slug: string, context: ReviewContext) {
  const attempt = await findTender(prisma, outletSlug, slug, context.actor.businessSlug);
  if (!attempt || !isGatewayProvider(attempt.method)) {
    throw new Problem(404, "TENDER_NOT_FOUND", "Gateway tender not found.");
  }
  const provider = attempt.method;
  if (attempt.status !== "pending") return null;

  const providerReference = attempt.checkout_reference ?? attempt.reference;
  if (attempt.checkout_state === null && !providerReference) return null;
  if (provider === "khalti" && !providerReference) {
    const reason = reviewReason(attempt);
    if (attempt.checkout_state === null || (attempt.checkout_state === "initiating" && !reason)) return null;
    if (!attempt.review_reason) {
      await flagReview(attempt, context, reason === "INITIATION_INTERRUPTED" ? reason : "MISSING_PROVIDER_REFERENCE");
    }
    throw new PaymentError("PAYMENT_REVIEW_REQUIRED");
  }

  await serializableTransaction(db => recordReviewEvent(
    db, context, outletSlug, slug, "payment.verification_requested", { state: paymentState(attempt) },
  ));

  try {
    if (attempt.payment_currency !== saleCurrency) throw new PaymentError("PAYMENT_REVIEW_REQUIRED");
    const config = await assertAttemptGatewayConfig(prisma, provider, attempt);
    const scope = merchantPaymentScope(config);
    if (attempt.merchant_scope && scope !== attempt.merchant_scope) throw new PaymentError("PAYMENT_REVIEW_REQUIRED");
    const result = await getGatewayAdapter(provider).verifyPayment({ ...attempt, reference: providerReference }, config);
    return { attempt, result, scope };
  } catch (error) {
    await flagReview(attempt, context, lookupFailureReason(error), true);
    throw error;
  }
}

type GatewayLookup = Awaited<ReturnType<typeof lookupGatewayTender>>;

export async function applyGatewayVerification(
  db: DatabaseTransaction,
  context: ReviewContext,
  outletSlug: string,
  slug: string,
  lookup: GatewayLookup,
) {
  const tender = await findTender(db, outletSlug, slug, context.actor.businessSlug);
  if (!tender) throw new Problem(404, "TENDER_NOT_FOUND", "Gateway tender not found.");
  const status = (providerStatus: string | null) => ({
    state: tender.status, providerStatus, billSlug: tender.bill_slug,
    paymentStatus: paymentState(tender), reviewReason: reviewReason(tender),
  });
  if (tender.status !== "pending") {
    const incoming = lookup?.result.status;
    if ((incoming === "COMPLETE" && tender.status === "failed") ||
        (incoming === "CANCELED" && tender.status === "confirmed")) {
      await recordReviewEvent(db, context, outletSlug, slug, "payment.duplicate_prevented", {
        state: paymentState(tender), outcome: incoming, reason: "CONFLICTING_TERMINAL_RESULT",
      });
    }
    return status(null);
  }
  if (!lookup) return status(null);

  const { attempt, result, scope } = lookup;
  if (attempt.slug !== tender.slug || attempt.outlet_slug !== outletSlug
    || attempt.amount_paisa !== tender.amount_paisa || attempt.payment_currency !== tender.payment_currency
    || attempt.provider_profile !== tender.provider_profile || attempt.checkout_reference !== tender.checkout_reference
    || attempt.reference !== tender.reference) {
    throw new Problem(409, "BILL_CHANGED", "Refresh the current tender.");
  }

  const checkedAt = new Date();
  if (result.status === "PENDING") {
    const delayed = ["PENDING", "Pending", "Initiated"].includes(result.providerStatus);
    const reason = reviewReason(tender) ?? (result.providerStatus === "NOT_FOUND" ? "PROVIDER_NOT_FOUND" :
      delayed ? null : "PROVIDER_STATUS_UNCERTAIN");
    const updated = await db.billing_tenders.update({
      where: { slug, outlet_slug: outletSlug },
      data: {
        last_verified_at: checkedAt,
        ...(reason ? { review_reason: reason, checkout_state: "review" } : {}),
        recovery_version: { increment: 1 },
      },
    });
    if (reason && !tender.review_reason) {
      await recordReviewEvent(db, context, outletSlug, slug, "payment.review_created", { state: "requires_review", reason });
    }
    return { ...status(result.providerStatus), paymentStatus: paymentState(updated), reviewReason: reviewReason(updated) };
  }

  const bill = await getBill(db, outletSlug, tender.bill_slug);
  const totals = billSummary(bill);
  if (bill.invoices || totals.availablePaisa < 0 || tender.amount_paisa > totals.remainingPaisa) {
    throw new Problem(409, "FINANCIAL_SNAPSHOT_CONFLICT", "The saved payment no longer fits its bill.");
  }
  const date = businessDate((await readOutlet(db, outletSlug, context.actor.businessSlug)).time_zone);
  const state = result.status === "COMPLETE" ? "confirmed" : "failed";
  if (state === "confirmed" && !result.reference) throw new PaymentError("PAYMENT_EVIDENCE_REQUIRED");
  const updated = await db.billing_tenders.update({
    where: { slug, outlet_slug: outletSlug },
    data: {
      status: state,
      reference: state === "confirmed" ? result.reference : null,
      verified_reference: state === "confirmed" ? result.reference : null,
      merchant_scope: scope,
      last_verified_at: checkedAt,
      confirmed_at: state === "confirmed" ? checkedAt : null,
      business_date: date,
      recovery_version: { increment: 1 },
    },
  });
  await db.bills.update({ where: { slug: tender.bill_slug, orders: { outlet_slug: outletSlug } }, data: { version: { increment: 1 } } });
  await recordReviewEvent(db, context, outletSlug, slug, "payment.review_resolved", {
    previousState: paymentState(tender), state: paymentState(updated), evidence: "provider_lookup", outcome: result.status,
  });
  return { state, providerStatus: result.providerStatus, billSlug: tender.bill_slug, paymentStatus: paymentState(updated), reviewReason: null };
}

export async function handleDuplicateVerification(error: unknown, lookup: GatewayLookup, context: ReviewContext): Promise<never> {
  if (lookup && isPrismaError(error, "P2002")) {
    await flagReview(lookup.attempt, context, "DUPLICATE_PROVIDER_REFERENCE", true);
    throw new PaymentError("PAYMENT_REFERENCE_EXISTS");
  }
  throw error;
}
