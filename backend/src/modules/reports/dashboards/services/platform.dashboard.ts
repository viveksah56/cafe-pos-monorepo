import { prisma } from "@/infrastructure/database/client";

function normalizeMonthlyMinor(amountMinor: number, interval: string): number {
  if (interval === "yearly") return Math.round(amountMinor / 12);
  if (interval === "quarterly") return Math.round(amountMinor / 3);
  return amountMinor;
}

export async function readPlatformDashboard() {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const sevenDaysAhead = new Date(now.getTime() + 7 * 86_400_000);

  const [
    businesses,
    totalOutlets,
    subscriptions,
    paidInvoices,
    openInvoices,
    pendingCustomRequests,
    recentAuditDenied,
  ] = await Promise.all([
    prisma.businesses.findMany({
      select: {
        slug: true,
        name: true,
        support_email: true,
        resource_slugs: { select: { archived_at: true, allocated_at: true } },
        _count: { select: { outlets: true, users: true } },
      },
    }),
    prisma.outlets.count(),
    prisma.business_subscriptions.findMany({
      include: {
        business: { select: { slug: true, name: true } },
        price: {
          include: {
            version: { include: { plan: { select: { slug: true, name: true } } } },
          },
        },
      },
    }),
    prisma.subscription_invoices.aggregate({
      where: { status: "paid" },
      _sum: { total_minor: true },
      _count: { _all: true },
    }),
    prisma.subscription_invoices.aggregate({
      where: { status: "open" },
      _sum: { total_minor: true },
      _count: { _all: true },
    }),
    prisma.custom_plan_requests.count({
      where: { status: { in: ["submitted", "under_review"] } },
    }),
    prisma.audit_logs.count({
      where: { outcome: "denied" },
    }),
  ]);

  const activeBusinesses = businesses.filter((b) => !b.resource_slugs.archived_at).length;
  const suspendedBusinesses = businesses.length - activeBusinesses;
  const newBusinessesThisMonth = businesses.filter(
    (b) => b.resource_slugs.allocated_at >= monthStart,
  ).length;

  let activeSubscriptions = 0;
  let trialingSubscriptions = 0;
  let pastDueSubscriptions = 0;
  let cancelledSubscriptions = 0;
  let expiringSoon = 0;
  let mrrMinor = 0;

  const planDistribution = new Map<string, { planSlug: string; planName: string; count: number; mrrMinor: number }>();

  for (const sub of subscriptions) {
    const plan = sub.price.version.plan;
    const monthly = sub.status === "active" ? normalizeMonthlyMinor(sub.price.amount_minor, sub.price.interval) : 0;
    if (sub.status === "active") {
      activeSubscriptions += 1;
      mrrMinor += monthly;
      if (sub.period_end && sub.period_end <= sevenDaysAhead) expiringSoon += 1;
    } else if (sub.status === "trialing") {
      trialingSubscriptions += 1;
      if (sub.trial_ends_at && sub.trial_ends_at <= sevenDaysAhead) expiringSoon += 1;
    } else if (sub.status === "past_due") {
      pastDueSubscriptions += 1;
    } else if (sub.status === "cancelled") {
      cancelledSubscriptions += 1;
    }

    const bucket = planDistribution.get(plan.slug) ?? {
      planSlug: plan.slug,
      planName: plan.name,
      count: 0,
      mrrMinor: 0,
    };
    bucket.count += 1;
    bucket.mrrMinor += monthly;
    planDistribution.set(plan.slug, bucket);
  }

  const arrMinor = mrrMinor * 12;
  const eligibleChurnDenom = activeSubscriptions + cancelledSubscriptions;
  const churnRatePct =
    eligibleChurnDenom > 0 ? Math.round((cancelledSubscriptions / eligibleChurnDenom) * 1000) / 10 : null;
  const trialCohort = activeSubscriptions + trialingSubscriptions;
  const trialConversionPct =
    trialCohort > 0 ? Math.round((activeSubscriptions / trialCohort) * 1000) / 10 : null;

  return {
    scope: { type: "platform", currency: "NPR" },
    metrics: {
      totalBusinesses: businesses.length,
      activeBusinesses,
      suspendedBusinesses,
      newBusinessesThisMonth,
      totalOutlets,
      activeSubscriptions,
      trialingSubscriptions,
      pastDueSubscriptions,
      cancelledSubscriptions,
      expiringSoon,
      mrrMinor,
      arrMinor,
      collectedRevenueMinor: paidInvoices._sum.total_minor ?? 0,
      paidInvoicesCount: paidInvoices._count._all,
      outstandingInvoicesMinor: openInvoices._sum.total_minor ?? 0,
      outstandingInvoicesCount: openInvoices._count._all,
      pendingCustomRequests,
      churnRatePct,
      trialConversionPct,
      deniedSecurityEvents: recentAuditDenied,
    },
    charts: {
      planDistribution: Array.from(planDistribution.values()).sort((a, b) => b.count - a.count),
    },
    generatedAt: now.toISOString(),
  };
}
