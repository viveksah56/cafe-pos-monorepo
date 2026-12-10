import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { Prisma, subscription_invoices } from "@/prisma/generated/client";
import { RetryCommand } from "@/infrastructure/database/transactions";
import { Problem } from "@/error/app.error";
import { newSlug } from "@/shared/resources/slug";
import { availablePrice } from "../plans/services/plans.service.js";
import { findSubscription, recordSubscriptionEvent, subscriptionDetails, type Subscription, type SubscriptionActor } from "../repositories/subscriptions.repository.js";
import { daysAfter, periodEnd, requireTransition, type SubscriptionStatus } from "./subscriptions.status.js";
import { issueSubscriptionInvoice, voidUnstartedInvoices } from "../billing/services/subscription-invoice.service.js";
import type { PlatformInvoicePolicy } from "../billing/services/subscription-policy.js";

export async function transitionSubscription(
  db: DatabaseTransaction, current: Subscription, next: SubscriptionStatus, actor: SubscriptionActor,
  event: string, fields: Prisma.business_subscriptionsUncheckedUpdateInput = {}, metadata: Prisma.InputJsonObject = {},
) {
  requireTransition(current.status, next);
  const updated = await db.business_subscriptions.update({
    where: { slug: current.slug, business_slug: current.business_slug },
    data: { ...fields, status: next }, include: subscriptionDetails,
  });
  await recordSubscriptionEvent(db, updated, actor, event, current.status, metadata);
  return updated;
}

export async function selectSubscription(
  db: DatabaseTransaction, businessSlug: string, priceSlug: string, startTrial: boolean, actor: SubscriptionActor, now: Date,
) {
  const price = await availablePrice(db, priceSlug, businessSlug);
  const current = await findSubscription(db, businessSlug);
  if (startTrial && current?.trial_used_at) throw new Problem(409, "TRIAL_ALREADY_USED", "This business has already used its trial.");
  if (startTrial && (!price.version.trial_days || (current && current.status !== "pending"))) {
    throw new Problem(409, "PLAN_UNAVAILABLE", "This business and plan are not eligible for a trial.");
  }
  const status = startTrial ? "trialing" : "pending";
  const trial = startTrial ? { trial_used_at: now, trial_ends_at: daysAfter(now, price.version.trial_days) } : {};
  if (current) {
    if (!["pending", "expired", "cancelled"].includes(current.status)) {
      throw new Problem(409, "SUBSCRIPTION_ALREADY_ACTIVE", "Manage the existing subscription before starting a new term.");
    }
    await voidUnstartedInvoices(db, businessSlug);
    if (await db.subscription_invoices.count({ where: { business_slug: businessSlug, status: "open" } })) {
      throw new Problem(409, "SUBSCRIPTION_PAYMENT_PENDING", "Resolve the existing platform payment before selecting another price.");
    }
    return transitionSubscription(db, current, status, actor, startTrial ? "trial_started" : "plan_selected",
      { price_slug: price.slug, next_price_slug: null, period_start: null, period_end: null, grace_ends_at: null,
        anchor_day: null, cancel_at_period_end: false, ...trial }, { priceSlug });
  }
  const slug = newSlug("subscription");
  const result = await db.business_subscriptions.createMany({
    data: [{ slug, business_slug: businessSlug, price_slug: price.slug, status, ...trial }], skipDuplicates: true,
  });
  if (!result.count) throw new RetryCommand();
  const created = (await findSubscription(db, businessSlug))!;
  await recordSubscriptionEvent(db, created, actor, startTrial ? "trial_started" : "plan_selected", null, { priceSlug });
  return created;
}

export async function advanceSubscription(
  db: DatabaseTransaction, current: Subscription, now: Date, policy: PlatformInvoicePolicy | null,
) {
  if (current.status === "trialing" && current.trial_ends_at && now >= current.trial_ends_at) {
    return transitionSubscription(db, current, current.cancel_at_period_end ? "cancelled" : "expired", {}, "trial_ended",
      { cancel_at_period_end: false });
  }
  if (current.status === "active" && current.period_end && now >= current.period_end) {
    const paid = await db.subscription_invoices.findFirst({
      where: { subscription_slug: current.slug, business_slug: current.business_slug, purpose: "renewal",
        status: "paid", period_start: current.period_end },
    });
    if (paid) {
      const renewed = await activateSubscriptionInvoice(db, current, paid);
      return advanceSubscription(db, renewed, now, policy);
    }
    if (current.cancel_at_period_end) {
      await voidUnstartedInvoices(db, current.business_slug, "renewal");
      return transitionSubscription(db, current, "cancelled", {}, "cancelled_at_period_end",
        { cancel_at_period_end: false, next_price_slug: null });
    }
    const grace = daysAfter(current.period_end, current.price.version.grace_days);
    if (now >= grace) {
      await voidUnstartedInvoices(db, current.business_slug, "renewal");
      return transitionSubscription(db, current, "expired", {}, "period_expired", { grace_ends_at: grace });
    }
    current = await transitionSubscription(db, current, "past_due", {}, "period_past_due", { grace_ends_at: grace });
  }
  if (current.status === "past_due" && current.grace_ends_at && now >= current.grace_ends_at) {
    await voidUnstartedInvoices(db, current.business_slug, "renewal");
    return transitionSubscription(db, current, "expired", {}, "grace_expired");
  }
  if (current.status === "past_due" && policy && !current.cancel_at_period_end) {
    await issueSubscriptionInvoice(db, current, policy, {}, "renewal", now);
  }
  return current;
}

export async function activateSubscriptionInvoice(db: DatabaseTransaction, current: Subscription, invoice: subscription_invoices) {
  if (invoice.status !== "paid" || !invoice.paid_at || invoice.business_slug !== current.business_slug ||
      invoice.subscription_slug !== current.slug) {
    throw new Error("Only a matching paid platform invoice can activate a term");
  }
  const price = await db.subscription_plan_prices.findUniqueOrThrow({ where: { slug: invoice.price_slug } });
  const renewal = invoice.purpose === "renewal";
  const start = invoice.period_start ?? invoice.paid_at;
  const anchor = renewal ? current.anchor_day ?? start.getUTCDate() : start.getUTCDate();
  return transitionSubscription(db, current, "active", {}, renewal ? "renewed" : "activated", {
    price_slug: price.slug, next_price_slug: null, period_start: start, period_end: periodEnd(start, price.interval, anchor),
    anchor_day: anchor, grace_ends_at: null, cancel_at_period_end: false,
  }, { invoiceSlug: invoice.slug });
}

export async function requestPlanChange(
  db: DatabaseTransaction, current: Subscription, priceSlug: string, actor: SubscriptionActor,
) {
  if (!["active", "trialing"].includes(current.status) || current.cancel_at_period_end) {
    throw new Problem(409, "INVALID_SUBSCRIPTION_TRANSITION", "Only a current subscription can schedule a change.");
  }
  const price = await availablePrice(db, priceSlug, current.business_slug);
  if (await db.subscription_invoices.count({
    where: { business_slug: current.business_slug, OR: [
      { status: "open" },
      ...(current.period_end ? [{ status: "paid", purpose: "renewal", period_start: current.period_end }] : []),
    ] },
  })) {
    throw new Problem(409, "SUBSCRIPTION_PAYMENT_PENDING", "Resolve the existing platform invoice before changing the plan.");
  }
  if (current.status === "trialing") {
    // The trial deadline stays unchanged. The selected price applies only on conversion.
    return transitionSubscription(db, current, "trialing", actor, "conversion_plan_changed", { next_price_slug: price.slug === current.price_slug ? null : price.slug }, { priceSlug });
  }
  return transitionSubscription(db, current, "active", actor, "plan_change_scheduled",
    { next_price_slug: price.slug === current.price_slug ? null : price.slug }, { priceSlug });
}

export async function requestCancellation(db: DatabaseTransaction, current: Subscription, actor: SubscriptionActor) {
  if (!["pending", "trialing", "active", "past_due"].includes(current.status)) {
    throw new Problem(409, "INVALID_SUBSCRIPTION_TRANSITION", "The current subscription cannot be cancelled.");
  }
  if (current.status === "pending" || current.status === "past_due") {
    await voidUnstartedInvoices(db, current.business_slug);
    if (await db.subscription_invoices.count({ where: { business_slug: current.business_slug, status: "open" } })) {
      throw new Problem(409, "SUBSCRIPTION_PAYMENT_PENDING", "Resolve the existing platform payment before cancelling.");
    }
    return transitionSubscription(db, current, "cancelled", actor, "cancelled", { next_price_slug: null, cancel_at_period_end: false });
  }
  if (current.cancel_at_period_end) return current;
  if (current.status === "active") {
    const paidRenewal = await db.subscription_invoices.count({
      where: { subscription_slug: current.slug, business_slug: current.business_slug, status: "paid", purpose: "renewal",
        period_start: current.period_end },
    });
    if (paidRenewal) throw new Problem(409, "INVALID_SUBSCRIPTION_TRANSITION", "Contact the platform operator about a prepaid renewal.");
    await voidUnstartedInvoices(db, current.business_slug, "renewal");
  }
  if (await db.subscription_invoices.count({ where: { business_slug: current.business_slug, status: "open" } })) {
    throw new Problem(409, "SUBSCRIPTION_PAYMENT_PENDING", "Resolve the open platform invoice before cancelling this term.");
  }
  return transitionSubscription(db, current, current.status as SubscriptionStatus, actor, "cancellation_scheduled", {
    cancel_at_period_end: true, next_price_slug: null,
  });
}
