import type { Request, Response } from "express";
import { command } from "@/infrastructure/database/idempotent-command";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { Problem } from "@/error/app.error";
import { staffMutation, staffRequest } from "@/modules/access-control/services/auth-policy";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { respond } from "@/shared/http/api-response";
import { idempotencySchema, parseInput, slugSchema } from "@/shared/validation/input";
import type { Prisma } from "@/prisma/generated/client";
import { planSlugSchema } from "../../schema/subscriptions.schemas.js";
import {
  customPlanAssignSchema,
  customPlanRequestCreateSchema,
  customPlanRequestRejectSchema,
  platformCustomPlanCreateSchema,
} from "../schema/custom-plans.schemas.js";
import {
  acceptBusinessCustomPlanOffer,
  assignCustomPlan,
  createCustomPlanRequest,
  createPlatformCustomPlan,
  listBusinessCustomPlanOffers,
  listPlatformCustomPlanRequests,
  rejectCustomPlanRequest,
} from "../services/custom-plans.service.js";

function requireOwner(actor: StaffSession, business: string) {
  if (actor.businessSlug !== business) throw new Problem(404, "SUBSCRIPTION_NOT_FOUND", "Subscription account not found.");
  if (actor.roleSlug !== "role-owner") throw new Problem(403, "SUBSCRIPTION_ACCESS_DENIED", "Only the business owner can manage subscriptions.");
}

function platformWrite<T extends Prisma.InputJsonObject>(
  req: Request,
  operation: string,
  input: unknown,
  work: (db: DatabaseTransaction, actor: StaffSession) => Promise<T>,
) {
  const key = parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");
  return staffMutation(req, "platform.manage", (db, actor) =>
    command(db, `subscription-platform:${actor.userSlug}`, operation, key, input, () => work(db, actor)),
  );
}

function ownerWrite<T extends Prisma.InputJsonObject>(
  req: Request,
  operation: string,
  input: unknown,
  work: (db: DatabaseTransaction, business: string, actor: StaffSession) => Promise<T>,
) {
  const business = parseInput(slugSchema, req.params.businessSlug);
  const key = parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");
  return staffMutation(req, "outlet.read", (db, actor) => {
    requireOwner(actor, business);
    return command(db, `subscription:${business}:${actor.userSlug}`, operation, key, input, () =>
      work(db, business, actor),
    );
  });
}

export async function getPlatformCustomPlanRequests(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  const status = typeof req.query.status === "string" && req.query.status ? req.query.status : undefined;
  const items = await listPlatformCustomPlanRequests(status);
  respond.success(res, { data: items });
}

export async function postPlatformCustomPlan(req: Request, res: Response) {
  const input = parseInput(platformCustomPlanCreateSchema, req.body);
  const data = await platformWrite(req, "custom_plan.create", input, async (db, actor) => {
    const result = await createPlatformCustomPlan(db, actor.userSlug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor),
      req,
      action: "subscription.custom_plan_created",
      outcome: "success",
      targetKind: "subscription_plan",
      targetSlug: result.slug,
      metadata: { businessSlug: input.businessSlug ?? null, version: result.version },
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.created(res, { data, code: "CUSTOM_PLAN_CREATED" });
}

export async function postAssignCustomPlan(req: Request, res: Response) {
  const planSlug = parseInput(planSlugSchema, req.params.planSlug);
  const input = parseInput(customPlanAssignSchema, req.body);
  const data = await platformWrite(req, "custom_plan.assign", { planSlug, ...input }, async (db, actor) => {
    const assignment = await assignCustomPlan(db, planSlug, actor.userSlug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor),
      req,
      action: "subscription.custom_plan_assigned",
      outcome: "success",
      targetKind: "custom_plan_assignment",
      targetSlug: assignment.slug,
      metadata: { planSlug, businessSlug: input.businessSlug },
    });
    return assignment as unknown as Prisma.InputJsonObject;
  });
  respond.created(res, { data, code: "CUSTOM_PLAN_ASSIGNED" });
}

export async function postRejectCustomPlanRequest(req: Request, res: Response) {
  const requestSlug = parseInput(slugSchema, req.params.requestSlug);
  const input = parseInput(customPlanRequestRejectSchema, req.body);
  const data = await platformWrite(req, "custom_plan_request.reject", { requestSlug, ...input }, async (db, actor) => {
    const result = await rejectCustomPlanRequest(db, requestSlug, actor.userSlug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor),
      req,
      action: "subscription.custom_plan_request_rejected",
      outcome: "success",
      targetKind: "custom_plan_request",
      targetSlug: requestSlug,
      metadata: {},
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.success(res, { data, code: "CUSTOM_PLAN_REQUEST_REJECTED" });
}

export async function postBusinessCustomPlanRequest(req: Request, res: Response) {
  const input = parseInput(customPlanRequestCreateSchema, req.body);
  const data = await ownerWrite(req, "custom_plan.request", input, async (db, business, actor) => {
    const result = await createCustomPlanRequest(db, business, actor.userSlug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor),
      req,
      action: "subscription.custom_plan_requested",
      outcome: "success",
      targetKind: "custom_plan_request",
      targetSlug: result.slug,
      metadata: { businessSlug: business },
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.created(res, { data, code: "CUSTOM_PLAN_REQUEST_SUBMITTED" });
}

export async function getBusinessCustomPlanOffers(req: Request, res: Response) {
  const actor = await staffRequest(req, "outlet.read");
  const businessSlug = parseInput(slugSchema, req.params.businessSlug);
  requireOwner(actor, businessSlug);
  const data = await listBusinessCustomPlanOffers(businessSlug);
  respond.success(res, { data });
}

export async function postAcceptBusinessCustomPlanOffer(req: Request, res: Response) {
  const assignmentSlug = parseInput(slugSchema, req.params.offerSlug);
  const data = await ownerWrite(req, "custom_plan_offer.accept", { assignmentSlug }, async (db, business, actor) => {
    const result = await acceptBusinessCustomPlanOffer(db, business, assignmentSlug);
    await recordAudit(db, {
      ...staffAuditActor(actor),
      req,
      action: "subscription.custom_plan_offer_accepted",
      outcome: "success",
      targetKind: "custom_plan_assignment",
      targetSlug: assignmentSlug,
      metadata: { businessSlug: business, planSlug: result.planSlug },
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.success(res, { data, code: "CUSTOM_PLAN_OFFER_ACCEPTED" });
}
