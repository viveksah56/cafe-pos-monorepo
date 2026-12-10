import { env } from "@/config/env";
import { Problem } from "@/error/app.error";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { periodEnd } from "../../services/subscriptions.status.js";
import { canonicalPlanKey, features, isLimit, limits, mandatoryFeatures, type ConfiguredLimit, type Feature, type PlanLimit } from "./entitlements.constants.js";
import { accessAt, quotaUsage, type Access } from "./entitlements.policy.js";

const price = { version: { select: { plan_slug: true, version: true, grace_days: true, features: true } } } as const;

export class EntitlementError extends Problem {}

export function enforcementEnabled() {
  return env.SUBSCRIPTION_ENFORCEMENT === "managed";
}

function operational(access: Access) {
  return ["unrestricted", "legacy", "operational", "grace"].includes(access);
}

export async function getEntitlements(db: DatabaseTransaction, businessSlug: string, now = new Date()) {
  const managed = enforcementEnabled();
  const term = await db.business_subscriptions.findUnique({ where: { business_slug: businessSlug }, include: { price: { include: price } } });
  let selected = term?.price;
  let end = term?.period_end ?? null;
  // A verified prepaid term takes effect at its boundary, even before the job runs.
  if (managed && term?.status === "active" && end && now >= end && !term.cancel_at_period_end) {
    const renewal = await db.subscription_invoices.findFirst({
      where: { business_slug: businessSlug, subscription_slug: term.slug, period_start: end, status: "paid", purpose: "renewal" },
      select: { price: { include: price } },
    });
    if (renewal) {
      selected = renewal.price;
      end = periodEnd(end, selected.interval, term.anchor_day ?? end.getUTCDate());
    }
  }
  const access: Access = !managed ? "unrestricted" : term && selected ? accessAt({
    status: term.status, trialEndsAt: term.trial_ends_at, periodEnd: end, graceEndsAt: term.grace_ends_at,
    graceDays: selected.version.grace_days, cancelling: term.cancel_at_period_end,
  }, now) : "legacy";
  const configured = new Map<Feature | ConfiguredLimit, { enabled: boolean; quota: number | null }>();
  const invalid = new Set<Feature | ConfiguredLimit>();
  for (const row of selected?.version.features ?? []) {
    const key = canonicalPlanKey(row.feature_key);
    if (!key) continue;
    if (configured.has(key) || (!isLimit(key) && row.quota !== null) ||
        (isLimit(key) && row.quota !== null && row.quota < 0)) invalid.add(key);
    configured.set(key, row);
  }
  return {
    access, managed, subscriptionStatus: term?.status ?? null,
    plan: selected ? { slug: selected.version.plan_slug, version: selected.version.version } : null,
    features: Object.fromEntries(features.map(key => [key, access === "legacy" || access === "unrestricted" ||
      (operational(access) && (mandatoryFeatures.has(key) || (!invalid.has(key) && configured.get(key)?.enabled === true)))])) as Record<Feature, boolean>,
    quota: (key: PlanLimit) => access === "legacy" || access === "unrestricted" ? { maximum: null, valid: true }
      : { maximum: configured.get(key)?.enabled === false ? 0 : configured.get(key)?.quota ?? null,
          valid: configured.has(key) && !invalid.has(key) },
    invalid,
  };
}

export function assertOperational(access: Access) {
  if (operational(access)) return;
  if (access === "invalid") throw new EntitlementError(503, "ENTITLEMENT_CONFIGURATION_INVALID", "Subscription configuration needs review.");
  if (access === "expired") throw new EntitlementError(403, "SUBSCRIPTION_EXPIRED", "The subscription term has ended. Ask the owner about renewal.");
  if (access === "suspended") throw new EntitlementError(403, "SUBSCRIPTION_SUSPENDED", "Commercial operations are suspended. Contact the platform operator.");
  throw new EntitlementError(403, "SUBSCRIPTION_REQUIRED", "Activate a subscription or trial to use this operation.");
}

export async function requireFeature(db: DatabaseTransaction, businessSlug: string, key: Feature) {
  if (!enforcementEnabled()) return;
  const entitlements = await getEntitlements(db, businessSlug);
  assertOperational(entitlements.access);
  if (entitlements.invalid.has(key)) throw new EntitlementError(503, "ENTITLEMENT_CONFIGURATION_INVALID", "The plan feature configuration needs review.");
  if (!entitlements.features[key]) throw new EntitlementError(403, "FEATURE_NOT_AVAILABLE", "This feature is unavailable on the current plan.");
}

const active = { resource_slugs: { archived_at: null } } as const;
export function countUsage(db: DatabaseTransaction, businessSlug: string, limit: PlanLimit, now = new Date()) {
  const outlets = { business_slug: businessSlug, ...active };
  switch (limit) {
    case "max_outlets": return db.outlets.count({ where: outlets });
    case "max_staff": return db.users.count({
      where: { business_slug: businessSlug, active: true, removed_at: null, ...active,
        role_slug: { notIn: ["role-customer", "role-device", "role-platform-admin"] } },
    });
    case "max_registers": return db.registers.count({ where: { ...active, outlets } });
    case "max_devices": return db.devices.count({ where: {
      ...active, outlets, revoked_at: null, OR: [{ access_hash: { not: null } }, { enrollment_expires_at: { gt: now } }],
    } });
  }
}

const quotaErrors: Record<PlanLimit, [string, string]> = {
  max_outlets: ["PLAN_OUTLET_LIMIT_REACHED", "outlets"],
  max_staff: ["PLAN_STAFF_LIMIT_REACHED", "active staff accounts"],
  max_registers: ["PLAN_REGISTER_LIMIT_REACHED", "registers"],
  max_devices: ["PLAN_DEVICE_LIMIT_REACHED", "devices"],
};

export async function assertQuotaAvailable(db: DatabaseTransaction, businessSlug: string, limit: PlanLimit, extra = 1) {
  if (!enforcementEnabled()) return;
  const now = new Date();
  const state = await getEntitlements(db, businessSlug, now);
  // Registration checks the resources provisioned in its own uncommitted transaction.
  if (extra > 0) assertOperational(state.access);
  const { maximum, valid } = state.quota(limit);
  if (!valid) throw new EntitlementError(503, "ENTITLEMENT_CONFIGURATION_INVALID", "The plan limit configuration needs review.");
  if (maximum !== null && await countUsage(db, businessSlug, limit, now) + extra > maximum) {
    const [code, label] = quotaErrors[limit];
    throw new EntitlementError(409, code, `Your subscription allows a maximum of ${maximum} ${label}.`);
  }
}

export async function entitlementSummary(db: DatabaseTransaction, businessSlug: string, includeUsage: boolean) {
  const now = new Date();
  const state = await getEntitlements(db, businessSlug, now);
  const usage = includeUsage ? await Promise.all(limits.map(async key => {
    const { maximum, valid } = state.quota(key);
    return [key, quotaUsage(await countUsage(db, businessSlug, key, now), maximum, operational(state.access), valid)] as const;
  })) : [];
  return { access: state.access, managed: state.managed, subscriptionStatus: state.subscriptionStatus,
    plan: state.plan, features: state.features, limits: Object.fromEntries(usage) };
}
