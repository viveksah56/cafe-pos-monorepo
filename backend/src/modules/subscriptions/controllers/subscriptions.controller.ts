import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "@/infrastructure/database/client";
import { command } from "@/infrastructure/database/idempotent-command";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { Problem } from "@/error/app.error";
import { staffMutation, staffRequest } from "@/modules/access-control/services/auth-policy";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { respond } from "@/shared/http/api-response";
import { pageQuery, pageResult } from "@/shared/http/pagination";
import { idempotencySchema, parseInput, slugSchema } from "@/shared/validation/input";
import type { Prisma } from "@/prisma/generated/client";
import { invoicePolicy } from "../billing/services/subscription-policy.js";
import { invoiceData, issueSubscriptionInvoice } from "../billing/services/subscription-invoice.service.js";
import {
  availablePrice, createPlan, duplicatePlan, getPlan, getPlanStatusSummary, getPlanSubscriptionCounts,
  listPlans, planData, previewPlan, publishPlanVersion, setPlanLifecycleStatus, updatePlan,
} from "../plans/services/plans.service.js";
import { listSubscriptionFeatures } from "../features/services/features.service.js";
import {
  findSubscription, listSubscriptions, subscriptionData, subscriptionDetails, type Subscription, type SubscriptionActor,
} from "../repositories/subscriptions.repository.js";
import { advanceSubscription, requestCancellation, requestPlanChange, selectSubscription, transitionSubscription } from "../services/subscriptions.service.js";
import {
  noSubscriptionBody, planCreateSchema, planDuplicateSchema, planSelectionSchema, planSlugSchema, planUpdateSchema, planVersionSchema,
} from "../schema/subscriptions.schemas.js";
import { subscriptionStatuses, type SubscriptionStatus } from "../services/subscriptions.status.js";

const slugParam = (req: Request, name: string) => parseInput(slugSchema, req.params[name]);
const planParam = (req: Request) => parseInput(planSlugSchema, req.params.planSlug);
const actorContext = (actor: StaffSession, res: Response): SubscriptionActor => ({
  userSlug: actor.userSlug, requestRef: res.locals.requestRef as string | undefined,
});

function requireOwner(actor: StaffSession, business: string) {
  if (actor.businessSlug !== business) throw new Problem(404, "SUBSCRIPTION_NOT_FOUND", "Subscription account not found.");
  if (actor.roleSlug !== "role-owner") throw new Problem(403, "SUBSCRIPTION_ACCESS_DENIED", "Only the business owner can manage subscriptions.");
}

async function ownerRead(req: Request) {
  const actor = await staffRequest(req, "outlet.read");
  const businessSlug = slugParam(req, "businessSlug");
  requireOwner(actor, businessSlug);
  return businessSlug;
}

function ownerWrite<T extends Prisma.InputJsonObject>(
  req: Request, res: Response, operation: string, input: unknown,
  work: (db: DatabaseTransaction, business: string, actor: SubscriptionActor) => Promise<T>,
) {
  const business = slugParam(req, "businessSlug");
  const key = parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");
  return staffMutation(req, "outlet.read", (db, actor) => {
    requireOwner(actor, business);
    return command(db, `subscription:${business}:${actor.userSlug}`, operation, key, input,
      () => work(db, business, actorContext(actor, res)));
  });
}

function platformWrite<T extends Prisma.InputJsonObject>(
  req: Request, operation: string, input: unknown, work: (db: DatabaseTransaction, actor: StaffSession) => Promise<T>,
) {
  const key = parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");
  return staffMutation(req, "platform.manage", (db, actor) =>
    command(db, `subscription-platform:${actor.userSlug}`, operation, key, input, () => work(db, actor)));
}

function requireSubscription(current: Subscription | null): Subscription {
  if (!current) throw new Problem(404, "SUBSCRIPTION_NOT_FOUND", "No subscription is recorded for this business.");
  return current;
}

function requireInvoicePolicy() {
  const policy = invoicePolicy();
  if (!policy) throw new Problem(503, "PLATFORM_BILLING_UNAVAILABLE", "Platform billing policy is awaiting approval.");
  return policy;
}

export const plans = (publicOnly: boolean) => async (req: Request, res: Response) => {
  if (!publicOnly) await staffRequest(req, "platform.manage");
  const scope = publicOnly ? "public-subscription-plans" : "platform-subscription-plans";
  const { limit, after } = pageQuery(req.query, scope);
  const filters = !publicOnly
    ? {
        status: typeof req.query.status === "string" && req.query.status ? req.query.status : undefined,
        planType: typeof req.query.planType === "string" && req.query.planType ? req.query.planType : undefined,
        visibility: typeof req.query.visibility === "string" && req.query.visibility ? req.query.visibility : undefined,
        search: typeof req.query.search === "string" && req.query.search ? req.query.search : undefined,
      }
    : undefined;
  const rows = await listPlans(publicOnly, limit, after, filters);
  if (publicOnly) {
    respond.success(res, pageResult(rows.map((row) => planData(row)), limit, scope));
    return;
  }
  const [counts, summary] = await Promise.all([
    getPlanSubscriptionCounts(rows.map((r) => r.slug)),
    getPlanStatusSummary(),
  ]);
  const paged = pageResult(rows.map((row) => planData(row, counts.get(row.slug) ?? 0)), limit, scope);
  respond.success(res, { ...paged, meta: { ...(paged.meta ?? {}), summary } });
};

export const plan = (publicOnly: boolean) => async (req: Request, res: Response) => {
  if (!publicOnly) await staffRequest(req, "platform.manage");
  const businessSlug = typeof req.query.businessSlug === "string" ? req.query.businessSlug : undefined;
  respond.success(res, { data: await getPlan(planParam(req), publicOnly, businessSlug) });
};

export async function getPlatformFeatures(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listSubscriptionFeatures() });
}

export async function previewPlatformPlan(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await previewPlan(planParam(req)) });
}

export async function duplicatePlatformPlan(req: Request, res: Response) {
  const sourceSlug = planParam(req);
  const input = parseInput(planDuplicateSchema, req.body);
  const data = await platformWrite(req, "plan.duplicate", { sourceSlug, input }, async (db, actor) => {
    const result = await duplicatePlan(db, sourceSlug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor), req, action: "subscription.plan_duplicated", outcome: "success",
      targetKind: "subscription_plan", targetSlug: result.slug, metadata: { sourceSlug, version: result.version },
    });
    return result;
  });
  respond.created(res, { data, code: "SUBSCRIPTION_PLAN_DUPLICATED" });
}

export const setPlatformPlanLifecycle = (targetStatus: "published" | "draft" | "archived", action: string, code: string) =>
  async (req: Request, res: Response) => {
    const slug = planParam(req);
    const data = await platformWrite(req, `plan.${targetStatus}`, { slug, targetStatus }, async (db, actor) => {
      const result = await setPlanLifecycleStatus(db, slug, targetStatus);
      await recordAudit(db, {
        ...staffAuditActor(actor), req, action, outcome: "success",
        targetKind: "subscription_plan", targetSlug: slug, metadata: { status: targetStatus },
      });
      return result;
    });
    respond.success(res, { data, code });
  };

export async function createPlatformPlan(req: Request, res: Response) {
  const input = parseInput(planCreateSchema, req.body);
  const data = await platformWrite(req, "plan.create", input, async (db, actor) => {
    const result = await createPlan(db, input);
    await recordAudit(db, {
      ...staffAuditActor(actor), req, action: "subscription.plan_created", outcome: "success",
      targetKind: "subscription_plan", targetSlug: result.slug, metadata: { version: result.version },
    });
    return result;
  });
  respond.created(res, { data, code: "SUBSCRIPTION_PLAN_CREATED" });
}

export async function changePlatformPlan(req: Request, res: Response) {
  const slug = planParam(req);
  const input = parseInput(planUpdateSchema, req.body);
  const data = await platformWrite(req, "plan.update", { slug, input }, async (db, actor) => {
    const result = await updatePlan(db, slug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor), req, action: "subscription.plan_updated", outcome: "success",
      targetKind: "subscription_plan", targetSlug: slug, metadata: input,
    });
    return result;
  });
  respond.success(res, { data });
}

export async function publishPlatformVersion(req: Request, res: Response) {
  const slug = planParam(req);
  const input = parseInput(planVersionSchema, req.body);
  const data = await platformWrite(req, "plan.publish", { slug, input }, async (db, actor) => {
    const result = await publishPlanVersion(db, slug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor), req, action: "subscription.prices_published", outcome: "success",
      targetKind: "subscription_plan", targetSlug: slug, metadata: { version: result.version },
    });
    return result;
  });
  respond.created(res, { data, code: "SUBSCRIPTION_PLAN_PUBLISHED" });
}

export async function getOwnerSubscription(req: Request, res: Response) {
  const business = await ownerRead(req);
  const current = await findSubscription(prisma, business);
  respond.success(res, {
    code: "SUBSCRIPTION_FETCHED",
    data: { subscription: current ? subscriptionData(current) : null, invoicePolicyAvailable: Boolean(invoicePolicy()), checkoutAvailable: false },
  });
}

export async function trial(req: Request, res: Response) {
  const input = parseInput(planSelectionSchema, req.body);
  const data = await ownerWrite(req, res, "subscription.trial", input, async (db, business, actor) =>
    subscriptionData(await selectSubscription(db, business, input.priceSlug, true, actor, new Date())));
  respond.created(res, { data, code: "SUBSCRIPTION_TRIAL_STARTED" });
}

export async function checkout(req: Request, res: Response) {
  const input = parseInput(planSelectionSchema, req.body);
  const data = await ownerWrite(req, res, "subscription.invoice", input, async (db, business, actor) => {
    const policy = requireInvoicePolicy();
    const now = new Date();
    let current = await findSubscription(db, business);
    if (current) current = await advanceSubscription(db, current, now, policy);
    if (current && ["pending", "trialing", "expired"].includes(current.status) &&
        (current.next_price_slug ?? current.price_slug) === input.priceSlug && !current.cancel_at_period_end) {
      if (current.status === "expired") {
        const open = await db.subscription_invoices.findFirst({ where: { business_slug: business, status: "open" } });
        if (open?.purpose === "renewal") throw new Problem(409, "SUBSCRIPTION_PAYMENT_PENDING", "Resolve the earlier renewal before purchasing another term.");
      }
      if (["pending", "expired"].includes(current.status) && !await db.subscription_invoices.count({
        where: { business_slug: business, status: "open", price_slug: input.priceSlug },
      })) {
        await availablePrice(db, input.priceSlug, business);
      }
    } else {
      current = await selectSubscription(db, business, input.priceSlug, false, actor, now);
    }
    const invoice = await issueSubscriptionInvoice(db, current, policy, actor, "activation", now);
    return { invoice: invoiceData(invoice), checkoutAvailable: false };
  });
  respond.success(res, { data, code: "SUBSCRIPTION_INVOICE_READY" });
}

export async function renew(req: Request, res: Response) {
  const input = parseInput(noSubscriptionBody, req.body);
  const data = await ownerWrite(req, res, "subscription.renew", input, async (db, business, actor) => {
    const policy = requireInvoicePolicy();
    const now = new Date();
    const current = await advanceSubscription(db, requireSubscription(await findSubscription(db, business)), now, policy);
    if (!["active", "past_due"].includes(current.status) || current.cancel_at_period_end || !current.period_end) {
      throw new Problem(409, "INVALID_SUBSCRIPTION_TRANSITION", "Renewal is unavailable in the current subscription status.");
    }
    const prepaid = await db.subscription_invoices.findFirst({
      where: { subscription_slug: current.slug, business_slug: business, purpose: "renewal", status: "paid", period_start: current.period_end },
    });
    if (prepaid) return { invoice: invoiceData(prepaid), checkoutAvailable: false };
    const invoice = await issueSubscriptionInvoice(db, current, policy, actor, "renewal", now);
    return { invoice: invoiceData(invoice), checkoutAvailable: false };
  });
  respond.success(res, { data, code: "SUBSCRIPTION_RENEWAL_READY" });
}

export async function cancel(req: Request, res: Response) {
  const input = parseInput(noSubscriptionBody, req.body);
  const data = await ownerWrite(req, res, "subscription.cancel", input, async (db, business, actor) =>
    subscriptionData(await requestCancellation(db, requireSubscription(await findSubscription(db, business)), actor)));
  respond.success(res, { data, code: "SUBSCRIPTION_CANCELLATION_RECORDED" });
}

export async function changePlan(req: Request, res: Response) {
  const input = parseInput(planSelectionSchema, req.body);
  const data = await ownerWrite(req, res, "subscription.change_plan", input, async (db, business, actor) =>
    subscriptionData(await requestPlanChange(db, requireSubscription(await findSubscription(db, business)), input.priceSlug, actor)));
  respond.success(res, { data, code: "SUBSCRIPTION_PLAN_CHANGE_RECORDED" });
}

export const history = (kind: "invoices" | "payments" | "events") => async (req: Request, res: Response) => {
  const business = await ownerRead(req);
  const scope = ["subscriptions", business, kind].join(":");
  const { limit, after } = pageQuery(req.query, scope);
  const cursor = after ? { slug: { gt: after } } : {};
  const paging = { orderBy: { slug: "asc" as const }, take: limit + 1 };
  if (kind === "invoices") {
    const invoices = await prisma.subscription_invoices.findMany({ where: { business_slug: business, ...cursor }, ...paging });
    respond.success(res, pageResult(invoices.map(invoiceData), limit, scope));
  } else if (kind === "payments") {
    const payments = await prisma.subscription_payments.findMany({
      where: { invoice: { business_slug: business }, ...cursor }, ...paging,
    });
    respond.success(res, pageResult(payments.map(payment => ({
      slug: payment.slug, invoiceSlug: payment.invoice_slug, status: payment.status, provider: payment.provider,
      amountMinor: payment.amount_minor, currency: payment.currency, providerReference: payment.provider_reference,
      verifiedAt: payment.verified_at?.toISOString() ?? null, reviewReason: payment.review_reason,
    })), limit, scope));
  } else {
    const events = await prisma.subscription_events.findMany({
      where: { subscription: { business_slug: business }, ...cursor }, ...paging,
    });
    respond.success(res, pageResult(events.map(event => ({
      slug: event.slug, event: event.event_type, previousStatus: event.previous_status, status: event.new_status,
      createdAt: event.created_at.toISOString(), details: event.metadata,
    })), limit, scope));
  }
};

export async function providerCheckoutUnavailable(req: Request, res: Response) {
  const invoice = slugParam(req, "invoiceSlug");
  await ownerWrite(req, res, "subscription.provider_checkout", { invoice }, async (db, business) => {
    if (!await db.subscription_invoices.findFirst({ where: { slug: invoice, business_slug: business } })) {
      throw new Problem(404, "SUBSCRIPTION_INVOICE_NOT_FOUND", "Subscription invoice not found.");
    }
    throw new Problem(503, "PLATFORM_BILLING_UNAVAILABLE", "No approved platform checkout provider is enabled.");
  });
}

const statusFilter = z.enum(subscriptionStatuses).optional();
export async function platformSubscriptions(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  const status = parseInput(statusFilter, req.query.status);
  const scope = "platform-subscriptions:" + (status ?? "all");
  const { limit, after } = pageQuery(req.query, scope);
  respond.success(res, pageResult((await listSubscriptions(limit, after, status)).map(subscriptionData), limit, scope));
}

const bySlug = (slug: string) => prisma.business_subscriptions.findUnique({ where: { slug }, include: subscriptionDetails });
export async function platformSubscription(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: subscriptionData(requireSubscription(await bySlug(slugParam(req, "subscriptionSlug")))) });
}

export const setSubscriptionSuspension = (suspend: boolean) => async (req: Request, res: Response) => {
  parseInput(noSubscriptionBody, req.body);
  const slug = slugParam(req, "subscriptionSlug");
  const data = await platformWrite(req, "subscription.suspension", { slug, suspend }, async (db, actor) => {
    const current = requireSubscription(await db.business_subscriptions.findUnique({ where: { slug }, include: subscriptionDetails }));
    if (suspend === (current.status === "suspended")) return subscriptionData(current);
    const target = suspend ? "suspended" : current.suspended_from as SubscriptionStatus;
    const updated = await transitionSubscription(db, current, target, actorContext(actor, res), suspend ? "suspended" : "reactivated",
      { suspended_from: suspend ? current.status : null });
    return subscriptionData(suspend ? updated : await advanceSubscription(db, updated, new Date(), invoicePolicy()));
  });
  respond.success(res, { data });
};

export async function platformRevenue(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  const [data] = await prisma.$queryRaw<{ currency: string; grossMinor: string; taxMinor: string; paidInvoices: string }[]>`
    SELECT 'NPR' AS currency, COALESCE(SUM(total_minor::numeric), 0)::text AS "grossMinor",
           COALESCE(SUM(tax_minor::numeric), 0)::text AS "taxMinor", COUNT(*)::text AS "paidInvoices"
    FROM subscription_invoices WHERE status = 'paid'`;
  respond.success(res, { data: data! });
}
