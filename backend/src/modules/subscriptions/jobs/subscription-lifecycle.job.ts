import { prisma } from "@/infrastructure/database/client";
import { serializableTransaction } from "@/infrastructure/database/transactions";
import { logger } from "@/infrastructure/logger/logger";
import type { Prisma } from "@/prisma/generated/client";
import { subscriptionDetails } from "../repositories/subscriptions.repository.js";
import { advanceSubscription } from "../services/subscriptions.service.js";
import { invoicePolicy, type PlatformInvoicePolicy } from "../billing/services/subscription-policy.js";

export async function runSubscriptionLifecycle(now: Date, policy: PlatformInvoicePolicy | null) {
  const due: Prisma.business_subscriptionsWhereInput = {
    business: { resource_slugs: { archived_at: null } },
    OR: [
      { status: "trialing", trial_ends_at: { lte: now } },
      { status: "active", period_end: { lte: now } },
      { status: "past_due", grace_ends_at: { lte: now } },
      ...(policy ? [{ status: "past_due", invoices: { none: { status: "open" } } }] : []),
    ],
  };
  let after: string | undefined;
  let processed = 0;
  let failed = 0;
  for (;;) {
    const batch = await prisma.business_subscriptions.findMany({
      where: { ...due, ...(after ? { slug: { gt: after } } : {}) },
      orderBy: { slug: "asc" }, take: 100, select: { slug: true },
    });
    if (!batch.length) break;
    for (const entry of batch) {
      try {
        await serializableTransaction(async db => {
          const subscription = await db.business_subscriptions.findFirst({
            where: { slug: entry.slug, ...due }, include: subscriptionDetails,
          });
          if (subscription) await advanceSubscription(db, subscription, now, policy);
        });
        processed++;
      } catch {
        failed++;
        logger.error("subscription.lifecycle.failed", { subscriptionSlug: entry.slug });
      }
    }
    after = batch.at(-1)!.slug;
  }
  return { processed, failed };
}

export function runConfiguredSubscriptionLifecycle() {
  return runSubscriptionLifecycle(new Date(), invoicePolicy());
}
