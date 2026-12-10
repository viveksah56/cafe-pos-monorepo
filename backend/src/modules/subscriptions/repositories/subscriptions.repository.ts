import { prisma } from "@/infrastructure/database/client";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { Prisma, business_subscriptions } from "@/prisma/generated/client";
import { newSlug } from "@/shared/resources/slug";
import { priceDetails } from "../plans/services/plans.service.js";

export const subscriptionDetails = { price: { include: priceDetails }, next_price: { include: priceDetails } } as const;
export type Subscription = Prisma.business_subscriptionsGetPayload<{ include: typeof subscriptionDetails }>;
export type SubscriptionActor = { userSlug?: string; requestRef?: string };

export function findSubscription(db: DatabaseTransaction, businessSlug: string) {
  return db.business_subscriptions.findUnique({ where: { business_slug: businessSlug }, include: subscriptionDetails });
}

export function recordSubscriptionEvent(
  db: DatabaseTransaction, current: business_subscriptions, actor: SubscriptionActor,
  event: string, previous: string | null, metadata: Prisma.InputJsonObject = {},
) {
  return db.subscription_events.create({
    data: {
      slug: newSlug("subscription-event"), subscription_slug: current.slug, event_type: event,
      previous_status: previous, new_status: current.status, actor_slug: actor.userSlug,
      request_ref: actor.requestRef, metadata,
    },
  });
}

export function subscriptionData(row: Subscription) {
  const priceData = (price: Subscription["price"]) => ({
    slug: price.slug, amountMinor: price.amount_minor, currency: price.currency, interval: price.interval,
    planSlug: price.version.plan_slug, planName: price.version.plan.name, version: price.version.version,
  });
  return {
    slug: row.slug, businessSlug: row.business_slug, subscriptionStatus: row.status,
    price: priceData(row.price), nextPrice: row.next_price ? priceData(row.next_price) : null,
    trialUsed: row.trial_used_at !== null, trialEndsAt: row.trial_ends_at?.toISOString() ?? null,
    currentPeriodStart: row.period_start?.toISOString() ?? null, currentPeriodEnd: row.period_end?.toISOString() ?? null,
    graceEndsAt: row.grace_ends_at?.toISOString() ?? null, cancelAtPeriodEnd: row.cancel_at_period_end,
  };
}

export function listSubscriptions(limit: number, after?: string, status?: string) {
  return prisma.business_subscriptions.findMany({
    where: { status, ...(after ? { slug: { gt: after } } : {}) },
    orderBy: { slug: "asc" }, include: subscriptionDetails, take: limit + 1,
  });
}
