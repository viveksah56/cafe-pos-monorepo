import type { Request, Response } from "express";
import { command } from "@/infrastructure/database/idempotent-command";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { staffMutation, staffRequest } from "@/modules/access-control/services/auth-policy";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { respond } from "@/shared/http/api-response";
import { idempotencySchema, parseInput, slugSchema } from "@/shared/validation/input";
import type { Prisma } from "@/prisma/generated/client";
import {
  adminReasonSchema,
  announcementCreateSchema,
  couponCreateSchema,
  featureFlagUpdateSchema,
  platformSettingUpdateSchema,
  supportMessageCreateSchema,
  supportTicketCreateSchema,
  supportTicketUpdateSchema,
} from "../schema/platform.admin.schemas.js";
import {
  addSupportTicketMessage,
  createAnnouncement,
  createCoupon,
  createSupportTicket,
  deactivateCoupon,
  getPlatformBusinessDetail,
  getPlatformIntegrationsSummary,
  getPlatformOperationsHealth,
  listAnnouncements,
  listCoupons,
  listFeatureFlags,
  listPlatformAdministrators,
  listPlatformBusinesses,
  listPlatformDevices,
  listPlatformInvoices,
  listPlatformOutlets,
  listPlatformSecurityEvents,
  listPlatformSettings,
  listPlatformSubscriptionPayments,
  listPlatformUsers,
  listSupportTickets,
  publishAnnouncement,
  revokePlatformDevice,
  setPlatformUserStatus,
  updateSupportTicket,
  upsertFeatureFlag,
  upsertPlatformSetting,
} from "../services/platform.admin.service.js";

function platformWrite<T extends Prisma.InputJsonObject>(
  req: Request,
  operation: string,
  input: unknown,
  work: (db: DatabaseTransaction, actor: StaffSession) => Promise<T>,
) {
  const key = parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");
  return staffMutation(req, "platform.manage", (db, actor) =>
    command(db, `platform-admin:${actor.userSlug}`, operation, key, input, () => work(db, actor)),
  );
}

export async function getBusinesses(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  respond.success(res, { data: await listPlatformBusinesses({ search, status }) });
}

export async function getBusinessDetail(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  const businessSlug = parseInput(slugSchema, req.params.businessSlug);
  respond.success(res, { data: await getPlatformBusinessDetail(businessSlug) });
}

export async function getOutlets(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listPlatformOutlets() });
}

export async function getUsers(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  respond.success(res, { data: await listPlatformUsers(search) });
}

export const postUserStatus = (active: boolean) => async (req: Request, res: Response) => {
  const userSlug = parseInput(slugSchema, req.params.userSlug);
  const input = parseInput(adminReasonSchema, req.body);
  const data = await platformWrite(req, active ? "user.reactivate" : "user.suspend", { userSlug, ...input }, async (db, actor) => {
    const result = await setPlatformUserStatus(db, userSlug, active, actor.userSlug);
    await recordAudit(db, {
      ...staffAuditActor(actor), req,
      action: active ? "platform.user_reactivated" : "platform.user_suspended",
      outcome: "success", targetKind: "user", targetSlug: userSlug, metadata: { reason: input.reason },
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.success(res, { data });
};

export async function getDevices(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listPlatformDevices() });
}

export async function postDeviceRevoke(req: Request, res: Response) {
  const deviceSlug = parseInput(slugSchema, req.params.deviceSlug);
  const input = parseInput(adminReasonSchema, req.body);
  const data = await platformWrite(req, "device.revoke", { deviceSlug, ...input }, async (db, actor) => {
    const result = await revokePlatformDevice(db, deviceSlug);
    await recordAudit(db, {
      ...staffAuditActor(actor), req,
      action: "platform.device_revoked", outcome: "success",
      targetKind: "device", targetSlug: deviceSlug, metadata: { reason: input.reason },
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.success(res, { data });
}

export async function getInvoices(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listPlatformInvoices() });
}

export async function getSubscriptionPayments(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listPlatformSubscriptionPayments() });
}

export async function getCoupons(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listCoupons() });
}

export async function postCoupon(req: Request, res: Response) {
  const input = parseInput(couponCreateSchema, req.body);
  const data = await platformWrite(req, "coupon.create", input, async (db, actor) => {
    const result = await createCoupon(db, actor.userSlug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor), req, action: "platform.coupon_created", outcome: "success",
      targetKind: "subscription_coupon", targetSlug: result.slug, metadata: { code: result.code },
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.created(res, { data, code: "COUPON_CREATED" });
}

export async function postCouponDeactivate(req: Request, res: Response) {
  const couponSlug = parseInput(slugSchema, req.params.couponSlug);
  const data = await platformWrite(req, "coupon.deactivate", { couponSlug }, async (db, actor) => {
    const result = await deactivateCoupon(db, couponSlug);
    await recordAudit(db, {
      ...staffAuditActor(actor), req, action: "platform.coupon_deactivated", outcome: "success",
      targetKind: "subscription_coupon", targetSlug: couponSlug, metadata: {},
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.success(res, { data });
}

export async function getIntegrationsSummary(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await getPlatformIntegrationsSummary() });
}

export async function getOperationsHealth(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await getPlatformOperationsHealth() });
}

export async function getTickets(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listSupportTickets() });
}

export async function postTicket(req: Request, res: Response) {
  const input = parseInput(supportTicketCreateSchema, req.body);
  const data = await platformWrite(req, "ticket.create", input, async (db, actor) => {
    return (await createSupportTicket(db, actor.userSlug, input)) as unknown as Prisma.InputJsonObject;
  });
  respond.created(res, { data, code: "SUPPORT_TICKET_CREATED" });
}

export async function patchTicket(req: Request, res: Response) {
  const ticketSlug = parseInput(slugSchema, req.params.ticketSlug);
  const input = parseInput(supportTicketUpdateSchema, req.body);
  const data = await platformWrite(req, "ticket.update", { ticketSlug, ...input }, async (db) => {
    return (await updateSupportTicket(db, ticketSlug, input)) as unknown as Prisma.InputJsonObject;
  });
  respond.success(res, { data });
}

export async function postTicketMessage(req: Request, res: Response) {
  const ticketSlug = parseInput(slugSchema, req.params.ticketSlug);
  const input = parseInput(supportMessageCreateSchema, req.body);
  const data = await platformWrite(req, "ticket.message", { ticketSlug, ...input }, async (db, actor) => {
    return (await addSupportTicketMessage(db, ticketSlug, actor.userSlug, input)) as unknown as Prisma.InputJsonObject;
  });
  respond.created(res, { data, code: "TICKET_MESSAGE_ADDED" });
}

export async function getAnnouncements(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listAnnouncements() });
}

export async function postAnnouncement(req: Request, res: Response) {
  const input = parseInput(announcementCreateSchema, req.body);
  const data = await platformWrite(req, "announcement.create", input, async (db, actor) => {
    return (await createAnnouncement(db, actor.userSlug, input)) as unknown as Prisma.InputJsonObject;
  });
  respond.created(res, { data, code: "ANNOUNCEMENT_CREATED" });
}

export async function postAnnouncementPublish(req: Request, res: Response) {
  const slug = parseInput(slugSchema, req.params.announcementSlug);
  const data = await platformWrite(req, "announcement.publish", { slug }, async (db) => {
    return (await publishAnnouncement(db, slug)) as unknown as Prisma.InputJsonObject;
  });
  respond.success(res, { data });
}

export async function getAdministrators(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listPlatformAdministrators() });
}

export async function getSecurityEvents(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listPlatformSecurityEvents() });
}

export async function getSettings(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listPlatformSettings() });
}

export async function patchSetting(req: Request, res: Response) {
  const category = parseInput(slugSchema, req.params.category);
  const input = parseInput(platformSettingUpdateSchema, req.body);
  const data = await platformWrite(req, "setting.update", { category, ...input }, async (db, actor) => {
    const result = await upsertPlatformSetting(db, category, actor.userSlug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor), req, action: "platform.setting_updated", outcome: "success",
      targetKind: "platform_setting", targetSlug: result.key, metadata: { category },
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.success(res, { data });
}

export async function getFeatureFlags(req: Request, res: Response) {
  await staffRequest(req, "platform.manage");
  respond.success(res, { data: await listFeatureFlags() });
}

export async function patchFeatureFlag(req: Request, res: Response) {
  const key = parseInput(slugSchema, req.params.flagKey);
  const input = parseInput(featureFlagUpdateSchema, req.body);
  const data = await platformWrite(req, "feature_flag.update", { key, ...input }, async (db, actor) => {
    const result = await upsertFeatureFlag(db, key, actor.userSlug, input);
    await recordAudit(db, {
      ...staffAuditActor(actor), req, action: "platform.feature_flag_updated", outcome: "success",
      targetKind: "platform_feature_flag", targetSlug: key, metadata: { enabled: input.enabled },
    });
    return result as unknown as Prisma.InputJsonObject;
  });
  respond.success(res, { data });
}
