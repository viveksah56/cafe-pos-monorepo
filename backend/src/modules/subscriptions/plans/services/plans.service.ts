import { env } from "@/config/env";
import { canonicalPlanKey, isLimit } from "../../entitlements/services/entitlements.constants.js";
import { LIMIT_REGISTRY_BY_KEY } from "../../features/services/features.constants.js";
import type { z } from "zod";
import { Problem } from "@/error/app.error";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { prisma } from "@/infrastructure/database/client";
import { newSlug } from "@/shared/resources/slug";
import { saleCurrency } from "@/shared/money/currency";
import type {
  planCreateSchema,
  planDuplicateSchema,
  planUpdateSchema,
  planVersionSchema,
} from "../../schema/subscriptions.schemas.js";
import { PlanStatus, PlanVisibility } from "../types/plans.types.js";

export const versionDetails = {
  prices: { orderBy: { interval: "asc" } },
  features: { orderBy: { feature_key: "asc" } },
  limits: { orderBy: { limit_key: "asc" } },
} as const;
export const planVersions = { orderBy: { version: "desc" }, take: 1, include: versionDetails } as const;

export type PlanListFilters = {
  status?: string;
  planType?: string;
  visibility?: string;
  search?: string;
};

type PlanRow = Awaited<ReturnType<typeof prisma.subscription_plans.findMany<{
  include: { versions: typeof planVersions };
}>>>[number];

export function planData(plan: PlanRow, subscribedCount?: number) {
  return {
    slug: plan.slug,
    name: plan.name,
    description: plan.description,
    active: plan.active,
    planType: plan.plan_type,
    status: plan.status,
    visibility: plan.visibility,
    isRecommended: plan.is_recommended,
    displayOrder: plan.display_order,
    badgeLabel: plan.badge_label,
    iconName: plan.icon_name,
    accentColor: plan.accent_color,
    supportLevel: plan.support_level,
    isQuoteBased: plan.is_quote_based,
    ...(subscribedCount !== undefined ? { subscribedCount } : {}),
    versions: plan.versions.map((version) => ({
      slug: version.slug,
      version: version.version,
      effectiveFrom: version.effective_from.toISOString(),
      trialDays: version.trial_days,
      graceDays: version.grace_days,
      isPublished: version.is_published,
      notes: version.notes,
      prices: version.prices.map((price) => ({
        slug: price.slug,
        currency: price.currency,
        amountMinor: price.amount_minor,
        interval: price.interval,
      })),
      features: version.features.map((feature) => ({
        key: feature.feature_key,
        enabled: feature.enabled,
        limit: feature.quota,
      })),
      limits: version.limits.map((lim) => ({
        key: lim.limit_key,
        quota: lim.quota,
        enforced: lim.enforced,
      })),
    })),
  };
}

export async function listPlans(
  publicOnly: boolean,
  limit: number,
  after?: string,
  filters?: PlanListFilters,
) {
  const where = {
    ...(publicOnly
      ? { active: true, status: PlanStatus.PUBLISHED, visibility: PlanVisibility.PUBLIC }
      : {
          ...(filters?.status ? { status: filters.status } : {}),
          ...(filters?.planType ? { plan_type: filters.planType } : {}),
          ...(filters?.visibility ? { visibility: filters.visibility } : {}),
          ...(filters?.search
            ? {
                OR: [
                  { name: { contains: filters.search, mode: "insensitive" as const } },
                  { slug: { contains: filters.search, mode: "insensitive" as const } },
                  { description: { contains: filters.search, mode: "insensitive" as const } },
                ],
              }
            : {}),
        }),
    ...(after ? { slug: { gt: after } } : {}),
  };

  const rows = await prisma.subscription_plans.findMany({
    where,
    orderBy: publicOnly ? [{ display_order: "asc" }, { slug: "asc" }] : [{ slug: "asc" }],
    take: limit + 1,
    include: {
      versions: publicOnly
        ? { where: { is_published: true }, orderBy: { version: "desc" }, take: 1, include: versionDetails }
        : planVersions,
    },
  });
  return rows;
}

export async function getPlanSubscriptionCounts(planSlugs: string[]) {
  if (planSlugs.length === 0) return new Map<string, number>();
  const subs = await prisma.business_subscriptions.findMany({
    where: {
      status: { in: ["trialing", "active", "past_due", "pending"] },
      price: { version: { plan_slug: { in: planSlugs } } },
    },
    select: { price: { select: { version: { select: { plan_slug: true } } } } },
  });
  const counts = new Map<string, number>();
  for (const s of subs) {
    const pSlug = s.price.version.plan_slug;
    counts.set(pSlug, (counts.get(pSlug) ?? 0) + 1);
  }
  return counts;
}

export async function getPlanStatusSummary() {
  const grouped = await prisma.subscription_plans.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  const summary = { total: 0, published: 0, draft: 0, archived: 0 };
  for (const row of grouped) {
    const count = row._count._all;
    summary.total += count;
    if (row.status === PlanStatus.PUBLISHED) summary.published = count;
    else if (row.status === PlanStatus.DRAFT) summary.draft = count;
    else if (row.status === PlanStatus.ARCHIVED) summary.archived = count;
  }
  return summary;
}

export async function getPlan(slug: string, publicOnly: boolean, businessSlug?: string) {
  const plan = await prisma.subscription_plans.findFirst({
    where: {
      slug,
      ...(publicOnly ? { active: true, status: PlanStatus.PUBLISHED } : {}),
    },
    include: {
      versions: publicOnly
        ? { where: { is_published: true }, orderBy: { version: "desc" }, take: 1, include: versionDetails }
        : { ...planVersions, take: 100 },
    },
  });
  if (!plan) throw new Problem(404, "PLAN_NOT_FOUND", "Subscription plan not found.");
  if (publicOnly && plan.visibility === PlanVisibility.PRIVATE) {
    if (!businessSlug) throw new Problem(404, "PLAN_NOT_FOUND", "Subscription plan not found.");
    const assignment = await prisma.custom_plan_assignments.findFirst({
      where: {
        plan_slug: plan.slug,
        business_slug: businessSlug,
        status: { in: ["offered", "accepted"] },
        OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }],
      },
    });
    if (!assignment) throw new Problem(404, "PLAN_NOT_FOUND", "Subscription plan not found.");
  }
  return planData(plan);
}

export async function previewPlan(slug: string) {
  const plan = await prisma.subscription_plans.findUnique({
    where: { slug },
    include: { versions: planVersions },
  });
  if (!plan) throw new Problem(404, "PLAN_NOT_FOUND", "Subscription plan not found.");
  return planData(plan);
}

function normalizeFeaturesAndLimits(input: z.infer<typeof planVersionSchema>) {
  if (env.SUBSCRIPTION_ENFORCEMENT === "managed") {
    const seen = new Set<string>();
    for (const row of input.features) {
      const key = canonicalPlanKey(row.key);
      if (!key || seen.has(key) || (!isLimit(key) && row.limit !== null)) {
        throw new Problem(400, "ENTITLEMENT_CONFIGURATION_INVALID", "Use supported, distinct feature and limit keys.");
      }
      seen.add(key);
    }
  }
  const limitRows = new Map<string, { limit_key: string; quota: number | null; enforced: boolean }>();
  for (const f of input.features) {
    if (isLimit(f.key as never)) {
      limitRows.set(f.key, {
        limit_key: f.key,
        quota: f.enabled ? f.limit : 0,
        enforced: LIMIT_REGISTRY_BY_KEY.get(f.key)?.enforced ?? true,
      });
    }
  }
  for (const l of input.limits ?? []) {
    limitRows.set(l.key, {
      limit_key: l.key,
      quota: l.quota,
      enforced: LIMIT_REGISTRY_BY_KEY.get(l.key)?.enforced ?? l.enforced,
    });
  }
  return Array.from(limitRows.values());
}

export async function publishPlanVersion(
  db: DatabaseTransaction,
  slug: string,
  input: z.infer<typeof planVersionSchema>,
) {
  const plan = await db.subscription_plans.findUnique({ where: { slug }, include: { versions: planVersions } });
  if (!plan) throw new Problem(404, "PLAN_NOT_FOUND", "Subscription plan not found.");
  const latest = plan.versions[0]?.version ?? 0;
  const limitRows = normalizeFeaturesAndLimits(input);

  // Serialize publishers through the plan row; historical versions are insert-only.
  await db.subscription_plans.update({ where: { slug }, data: { updated_at: new Date() } });
  const version = await db.subscription_plan_versions.create({
    data: {
      slug: newSlug("plan-version"),
      plan_slug: slug,
      version: latest + 1,
      trial_days: input.trialDays,
      grace_days: input.graceDays,
      is_published: plan.status === PlanStatus.PUBLISHED,
      notes: input.notes ?? null,
      prices: {
        create: input.prices.map((price) => ({
          slug: newSlug("price"),
          currency: saleCurrency,
          interval: price.interval,
          amount_minor: price.amountMinor,
        })),
      },
      features: {
        create: input.features.map((feature) => ({
          feature_key: feature.key,
          enabled: feature.enabled,
          quota: feature.limit,
        })),
      },
      limits: {
        create: limitRows,
      },
    },
    select: { slug: true, version: true },
  });
  return { slug, versionSlug: version.slug, version: version.version };
}

export async function createPlan(
  db: DatabaseTransaction,
  { version, ...input }: z.infer<typeof planCreateSchema>,
) {
  const status = input.status ?? (input.active === false ? PlanStatus.DRAFT : PlanStatus.PUBLISHED);
  const active = status === PlanStatus.PUBLISHED;
  const result = await db.subscription_plans.createMany({
    data: [{
      slug: input.slug,
      name: input.name,
      description: input.description,
      active,
      plan_type: input.planType ?? "standard",
      status,
      visibility: input.visibility ?? PlanVisibility.PUBLIC,
      is_recommended: input.isRecommended ?? false,
      display_order: input.displayOrder ?? 100,
      badge_label: input.badgeLabel ?? null,
      icon_name: input.iconName ?? null,
      accent_color: input.accentColor ?? null,
      support_level: input.supportLevel ?? "standard",
      is_quote_based: input.isQuoteBased ?? false,
    }],
    skipDuplicates: true,
  });
  if (!result.count) throw new Problem(409, "PLAN_SLUG_EXISTS", "This plan slug already exists.");
  return publishPlanVersion(db, input.slug, version);
}

export async function updatePlan(
  db: DatabaseTransaction,
  slug: string,
  input: z.infer<typeof planUpdateSchema>,
) {
  const existing = await db.subscription_plans.findUnique({ where: { slug } });
  if (!existing) throw new Problem(404, "PLAN_NOT_FOUND", "Subscription plan not found.");

  const nextStatus =
    input.status ?? (input.active !== undefined ? (input.active ? PlanStatus.PUBLISHED : PlanStatus.DRAFT) : existing.status);
  const nextActive = nextStatus === PlanStatus.PUBLISHED;

  await db.subscription_plans.update({
    where: { slug },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.planType !== undefined ? { plan_type: input.planType } : {}),
      ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
      ...(input.isRecommended !== undefined ? { is_recommended: input.isRecommended } : {}),
      ...(input.displayOrder !== undefined ? { display_order: input.displayOrder } : {}),
      ...(input.badgeLabel !== undefined ? { badge_label: input.badgeLabel } : {}),
      ...(input.iconName !== undefined ? { icon_name: input.iconName } : {}),
      ...(input.accentColor !== undefined ? { accent_color: input.accentColor } : {}),
      ...(input.supportLevel !== undefined ? { support_level: input.supportLevel } : {}),
      ...(input.isQuoteBased !== undefined ? { is_quote_based: input.isQuoteBased } : {}),
      status: nextStatus,
      active: nextActive,
    },
  });
  return { slug, status: nextStatus, active: nextActive };
}

export async function duplicatePlan(
  db: DatabaseTransaction,
  sourceSlug: string,
  input: z.infer<typeof planDuplicateSchema>,
) {
  const source = await db.subscription_plans.findUnique({
    where: { slug: sourceSlug },
    include: { versions: planVersions },
  });
  if (!source) throw new Problem(404, "PLAN_NOT_FOUND", "Source subscription plan not found.");
  const latest = source.versions[0];
  if (!latest) throw new Problem(409, "PLAN_VERSION_MISSING", "Source plan has no version to duplicate.");

  return createPlan(db, {
    slug: input.newSlug,
    name: input.name ?? `${source.name} (Copy)`,
    description: source.description,
    planType: input.planType ?? (source.plan_type as "free" | "standard" | "enterprise" | "custom"),
    status: PlanStatus.DRAFT,
    visibility: input.visibility ?? (source.visibility as "public" | "private"),
    isRecommended: false,
    displayOrder: source.display_order + 1,
    badgeLabel: source.badge_label,
    iconName: source.icon_name,
    accentColor: source.accent_color,
    supportLevel: source.support_level as "community" | "standard" | "priority" | "dedicated",
    isQuoteBased: source.is_quote_based,
    version: {
      trialDays: latest.trial_days,
      graceDays: latest.grace_days,
      notes: `Duplicated from ${source.slug} v${latest.version}`,
      prices: latest.prices.map((p) => ({
        interval: p.interval as "monthly" | "quarterly" | "yearly",
        amountMinor: p.amount_minor,
      })),
      features: latest.features.map((f) => ({
        key: f.feature_key,
        enabled: f.enabled,
        limit: f.quota,
      })),
      limits: latest.limits.map((l) => ({
        key: l.limit_key,
        quota: l.quota,
        enforced: l.enforced,
      })),
    },
  });
}

export async function setPlanLifecycleStatus(
  db: DatabaseTransaction,
  slug: string,
  targetStatus: "published" | "draft" | "archived",
) {
  const plan = await db.subscription_plans.findUnique({
    where: { slug },
    include: { versions: { orderBy: { version: "desc" }, take: 1 } },
  });
  if (!plan) throw new Problem(404, "PLAN_NOT_FOUND", "Subscription plan not found.");

  if (targetStatus === PlanStatus.PUBLISHED && plan.versions[0]) {
    await db.subscription_plan_versions.update({
      where: { slug: plan.versions[0].slug },
      data: { is_published: true },
    });
  }
  await db.subscription_plans.update({
    where: { slug },
    data: {
      status: targetStatus,
      active: targetStatus === PlanStatus.PUBLISHED,
    },
  });
  return { slug, status: targetStatus, active: targetStatus === PlanStatus.PUBLISHED };
}

export const priceDetails = { version: { include: { plan: true } } } as const;

export async function availablePrice(db: DatabaseTransaction, slug: string, businessSlug?: string) {
  const price = await db.subscription_plan_prices.findUnique({ where: { slug }, include: priceDetails });
  if (!price) throw new Problem(404, "PLAN_NOT_FOUND", "Subscription price not found.");
  const latest = await db.subscription_plan_versions.findFirst({
    where: { plan_slug: price.version.plan_slug, is_published: true },
    orderBy: { version: "desc" },
    select: { slug: true },
  });
  if (!price.version.plan.active || price.version.plan.status !== PlanStatus.PUBLISHED || latest?.slug !== price.version_slug) {
    throw new Problem(409, "PLAN_UNAVAILABLE", "Select a current price from an available plan.");
  }
  if (price.version.plan.visibility === PlanVisibility.PRIVATE) {
    if (!businessSlug) {
      throw new Problem(403, "PLAN_UNAVAILABLE", "This private plan is restricted to an assigned business.");
    }
    const assignment = await db.custom_plan_assignments.findFirst({
      where: {
        plan_slug: price.version.plan_slug,
        business_slug: businessSlug,
        status: { in: ["offered", "accepted"] },
        OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }],
      },
    });
    if (!assignment) {
      throw new Problem(403, "PLAN_UNAVAILABLE", "This private plan is not assigned to your business.");
    }
  }
  return price;
}
