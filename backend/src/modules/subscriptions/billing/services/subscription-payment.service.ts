import { Problem } from "@/error/app.error";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { tokenDigest } from "@/shared/security/tokens";
import { newSlug } from "@/shared/resources/slug";
import { findSubscription, recordSubscriptionEvent } from "../../repositories/subscriptions.repository.js";
import { daysAfter } from "../../services/subscriptions.status.js";
import { activateSubscriptionInvoice } from "../../services/subscriptions.service.js";

// Integration boundary for an approved platform adapter. Never construct this evidence
// from client input or from a restaurant gateway. No runtime adapter is enabled.
export type PlatformPaymentEvidence = {
  provider: string; merchantScope: string; attemptSlug: string; merchantReference: string; providerReference: string;
  checkoutReference?: string; amountMinor: number; currency: string; outcome: "complete" | "failed"; paidAt: Date;
};

export async function claimPlatformPayment(
  db: DatabaseTransaction, businessSlug: string, invoiceSlug: string, provider: string, merchantScope: string, key: string, now = new Date(),
) {
  const invoice = await db.subscription_invoices.findFirst({ where: { slug: invoiceSlug, business_slug: businessSlug, status: "open" } });
  if (!invoice) throw new Problem(404, "SUBSCRIPTION_INVOICE_NOT_FOUND", "An open subscription invoice was not found.");
  const scope = tokenDigest(JSON.stringify([businessSlug, invoiceSlug, provider, merchantScope, key]));
  const existing = await db.subscription_payments.findFirst({ where: { invoice_slug: invoice.slug, status: { not: "failed" } } });
  if (existing) {
    if (existing.idempotency_key === scope) return { attempt: existing, initiated: false };
    throw new Problem(409, "SUBSCRIPTION_PAYMENT_PENDING", "Verify the existing platform payment before initiating another.");
  }
  const subscription = await findSubscription(db, businessSlug);
  const deadline = subscription?.period_end
    ? subscription.grace_ends_at ?? daysAfter(subscription.period_end, subscription.price.version.grace_days)
    : null;
  const mayPay = subscription?.slug === invoice.subscription_slug && !subscription.cancel_at_period_end &&
    (invoice.purpose === "renewal"
      ? ["active", "past_due"].includes(subscription.status) && !!deadline && now < deadline
      : ["pending", "trialing", "expired"].includes(subscription.status));
  if (!mayPay) throw new Problem(409, "INVALID_SUBSCRIPTION_TRANSITION", "This invoice is unavailable for checkout.");
  const created = await db.subscription_payments.createMany({
    data: [{ slug: newSlug("subscription-payment"), invoice_slug: invoice.slug, provider, merchant_scope: merchantScope,
      amount_minor: invoice.total_minor, currency: invoice.currency, idempotency_key: scope, status: "pending" }],
    skipDuplicates: true,
  });
  const attempt = await db.subscription_payments.findUnique({ where: { idempotency_key: scope } });
  if (!attempt || attempt.invoice_slug !== invoice.slug) throw new Problem(409, "SUBSCRIPTION_PAYMENT_PENDING", "A payment is already in progress.");
  return { attempt, initiated: created.count === 1 };
}

type PlatformCheckoutResult = { reference: string } | { reason: "PROVIDER_TIMEOUT" | "INITIATION_UNKNOWN" };

export async function recordPlatformCheckout(
  db: DatabaseTransaction, businessSlug: string, attemptSlug: string, result: PlatformCheckoutResult,
) {
  const attempt = await db.subscription_payments.findFirst({
    where: { slug: attemptSlug, invoice: { business_slug: businessSlug } },
    include: { invoice: { include: { subscription: true } } },
  });
  if (!attempt) throw new Problem(404, "SUBSCRIPTION_INVOICE_NOT_FOUND", "Platform payment attempt not found.");
  if (!["pending", "requires_review"].includes(attempt.status)) return;
  if ("reference" in result) {
    if (!/^[A-Za-z0-9._:-]{1,100}$/.test(result.reference) ||
        (attempt.checkout_reference && attempt.checkout_reference !== result.reference)) {
      throw new Problem(409, "SUBSCRIPTION_PAYMENT_MISMATCH", "The checkout reference does not match the existing platform payment.");
    }
    if (attempt.checkout_reference === result.reference) return;
    await db.subscription_payments.update({ where: { slug: attempt.slug }, data: { checkout_reference: result.reference } });
    return;
  }
  if (attempt.status === "requires_review") return;
  await db.subscription_payments.update({ where: { slug: attempt.slug }, data: { status: "requires_review", review_reason: result.reason } });
  const subscription = attempt.invoice.subscription;
  await recordSubscriptionEvent(db, subscription, {}, "payment_requires_review", subscription.status, {
    paymentSlug: attempt.slug, reason: result.reason,
  });
}

export async function applyPlatformVerification(db: DatabaseTransaction, evidence: PlatformPaymentEvidence, now: Date) {
  const attempt = await db.subscription_payments.findUnique({ where: { slug: evidence.attemptSlug }, include: { invoice: true } });
  if (!attempt || attempt.provider !== evidence.provider || attempt.merchant_scope !== evidence.merchantScope || evidence.merchantReference !== attempt.slug
      || (attempt.checkout_reference !== null && evidence.checkoutReference !== attempt.checkout_reference)
      || evidence.amountMinor !== attempt.amount_minor || evidence.currency !== attempt.currency
      || !/^[A-Za-z0-9._:-]{1,100}$/.test(evidence.providerReference)
      || !Number.isFinite(evidence.paidAt.getTime()) || evidence.paidAt > now || evidence.paidAt < attempt.created_at) {
    throw new Problem(409, "SUBSCRIPTION_PAYMENT_MISMATCH", "Provider evidence does not match the platform payment.");
  }
  const outcome = evidence.outcome === "complete" ? "confirmed" : "failed";
  if (attempt.status === "confirmed" || attempt.status === "failed") {
    if (attempt.status === outcome && attempt.provider_reference === evidence.providerReference) {
      return { state: attempt.status, invoiceSlug: attempt.invoice_slug, receiptNumber: attempt.invoice.receipt_number };
    }
    throw new Problem(409, "SUBSCRIPTION_PAYMENT_MISMATCH", "A different verified result is already recorded.");
  }
  const invoice = attempt.invoice;
  const duplicate = await db.subscription_payments.findFirst({
    where: { provider: attempt.provider, merchant_scope: attempt.merchant_scope,
      provider_reference: evidence.providerReference, slug: { not: attempt.slug } },
    select: { slug: true },
  });
  if (duplicate) throw new Problem(409, "SUBSCRIPTION_PAYMENT_MISMATCH", "The provider transaction is already recorded.");
  const subscription = await findSubscription(db, invoice.business_slug);
  if (invoice.status !== "open" || !subscription || invoice.subscription_slug !== subscription.slug
      || invoice.total_minor !== evidence.amountMinor || invoice.currency !== evidence.currency) {
    throw new Problem(409, "SUBSCRIPTION_PAYMENT_MISMATCH", "Provider evidence does not match an open platform invoice.");
  }
  const deadline = subscription.grace_ends_at ?? (subscription.period_end ? daysAfter(subscription.period_end, subscription.price.version.grace_days) : null);
  const reconciliation = invoice.purpose === "renewal"
    ? !["active", "past_due", "expired"].includes(subscription.status) || subscription.cancel_at_period_end
      || !invoice.period_start || invoice.period_start.getTime() !== subscription.period_end?.getTime()
      || !deadline || evidence.paidAt >= deadline
    : !["pending", "trialing", "expired"].includes(subscription.status);
  if (outcome === "confirmed" && reconciliation) {
    if (attempt.status !== "requires_review") {
      await db.subscription_payments.update({ where: { slug: attempt.slug }, data: { status: "requires_review", review_reason: "OUTCOME_OUTSIDE_TERM" } });
      await recordSubscriptionEvent(db, subscription, {}, "payment_requires_review", subscription.status, { invoiceSlug: invoice.slug });
    }
    return { state: "requires_review", invoiceSlug: invoice.slug, receiptNumber: null };
  }

  const recorded = await db.subscription_payments.updateMany({
    where: { slug: attempt.slug, status: { in: ["pending", "requires_review"] } },
    data: { status: outcome, provider_reference: evidence.providerReference, verified_at: now, review_reason: null },
  });
  if (recorded.count !== 1) throw new Problem(409, "SUBSCRIPTION_PAYMENT_PENDING", "Refresh the payment status.");
  await recordSubscriptionEvent(db, subscription, {}, "payment_verified", subscription.status, {
    invoiceSlug: invoice.slug, paymentSlug: attempt.slug, outcome,
  });
  if (outcome === "failed") return { state: outcome, invoiceSlug: invoice.slug, receiptNumber: null };

  const receiptNumber = "SR-" + invoice.invoice_number.slice(2);
  const paid = await db.subscription_invoices.update({
    where: { slug: invoice.slug, status: "open" },
    data: { status: "paid", paid_at: evidence.paidAt, receipt_number: receiptNumber },
  });
  if (!paid.period_start || paid.period_start <= now) await activateSubscriptionInvoice(db, subscription, paid);
  else await recordSubscriptionEvent(db, subscription, {}, "renewal_prepaid", subscription.status, { invoiceSlug: paid.slug });
  return { state: outcome, invoiceSlug: invoice.slug, receiptNumber };
}
