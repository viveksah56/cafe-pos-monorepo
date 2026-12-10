import { respond } from "@/shared/http/api-response";
import type { Request, Response } from "express";
import { prisma } from "../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { pageQuery, pageResult } from "@/shared/http/pagination";
import { commandScope, requireOutlet } from "@/modules/access-control/services/auth-policy";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { auditQuerySchema, auditSummaryQuerySchema } from "@/modules/audit/schema/audit.schema";
import {
  getActiveRetentionPolicy,
  listLegalHolds,
  placeLegalHold,
  releaseLegalHold,
  upsertRetentionPolicy,
} from "@/modules/audit/retention/services/retention.service";
import { createArchiveBatch, listArchiveBatches } from "@/modules/audit/archival/services/archive.service";
import { createAuditExport, downloadAuditExport, listAuditExports } from "@/modules/audit/exports/services/export.service";
import { evaluateBusinessRetention } from "@/modules/audit/jobs/services/audit-retention.job";
import type {
  archiveBatchCreateSchema,
  legalHoldCreateSchema,
  retentionPolicySchema,
} from "@/modules/audit/retention/schema/retention.schemas";
import type { auditExportCreateSchema } from "@/modules/audit/exports/schema/export.schemas";

class AuditController {
  async list(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const query = res.locals.validatedQuery as ReturnType<typeof auditQuerySchema.parse>;
    if (query.outletSlug) requireOutlet(actor, query.outletSlug);

    const scope = [
      "audit",
      commandScope(actor),
      query.outletSlug ?? "",
      query.action ?? "",
      query.outcome ?? "",
      query.actorType ?? "",
      query.q ?? "",
      query.from ?? "",
      query.to ?? "",
    ].join(":");

    const { after, limit } = pageQuery(query, scope);
    const needle = query.q?.trim();

    const where = {
      business_slug: actor.businessSlug,
      ...(query.outletSlug
        ? { outlet_slug: query.outletSlug }
        : actor.roleSlug === "role-owner"
          ? {}
          : { OR: [{ outlet_slug: null }, { outlet_slug: { in: actor.outletSlugs } }] }),
      ...(query.action ? { action: query.action } : {}),
      ...(query.outcome ? { outcome: query.outcome } : {}),
      ...(query.actorType ? { actor_type: query.actorType } : {}),
      ...((query.from || query.to)
        ? {
          created_at: {
            ...(query.from ? { gte: new Date(query.from) } : {}),
            ...(query.to ? { lte: new Date(query.to) } : {}),
          },
        }
        : {}),
      ...(needle
        ? {
          AND: [
            {
              OR: [
                { action: { contains: needle, mode: "insensitive" as const } },
                { actor_email: { contains: needle, mode: "insensitive" as const } },
                { actor_role_slug: { contains: needle, mode: "insensitive" as const } },
                { target_slug: { contains: needle, mode: "insensitive" as const } },
                { ip_address: { contains: needle, mode: "insensitive" as const } },
                { request_ref: { contains: needle, mode: "insensitive" as const } },
              ],
            },
          ],
        }
        : {}),
    };

    const rows = await prisma.audit_logs.findMany({
      where,
      orderBy: [{ created_at: "desc" }, { slug: "desc" }],
      ...(after ? { cursor: { slug: after }, skip: 1 } : {}),
      take: limit + 1,
    });

    respond.success(res, pageResult(
        rows.map((row) => ({
          slug: row.slug,
          businessSlug: row.business_slug,
          outletSlug: row.outlet_slug,
          actorType: row.actor_type,
          actorUserSlug: row.actor_user_slug,
          actorEmail: row.actor_email,
          actorRoleSlug: row.actor_role_slug,
          deviceSlug: row.device_slug,
          action: row.action,
          requiredPermission: row.required_permission,
          outcome: row.outcome,
          targetKind: row.target_kind,
          targetSlug: row.target_slug,
          requestRef: row.request_ref,
          ipAddress: row.ip_address,
          userAgent: row.user_agent,
          deviceType: row.device_type,
          deviceOs: row.device_os,
          deviceBrowser: row.device_browser,
          metadata: row.metadata,
          createdAt: row.created_at.toISOString(),
        })),
        limit,
        scope,
      ));
  }

  async summary(_req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const query = res.locals.validatedQuery as ReturnType<typeof auditSummaryQuerySchema.parse>;
    if (query.outletSlug) requireOutlet(actor, query.outletSlug);

    const where = {
      business_slug: actor.businessSlug,
      ...(query.outletSlug
        ? { outlet_slug: query.outletSlug }
        : actor.roleSlug === "role-owner"
          ? {}
          : { OR: [{ outlet_slug: null }, { outlet_slug: { in: actor.outletSlugs } }] }),
    };

    const [byOutcome, byDeviceType] = await Promise.all([
      prisma.audit_logs.groupBy({ by: ["outcome"], where, _count: { _all: true } }),
      prisma.audit_logs.groupBy({ by: ["device_type"], where, _count: { _all: true } }),
    ]);

    if (!byOutcome) throw new Problem(500, "AUDIT_SUMMARY_FAILED", "Could not summarize audit logs");

    respond.success(res, {
      data: {
        outcomes: Object.fromEntries(byOutcome.map((row) => [row.outcome, row._count._all])),
        deviceTypes: Object.fromEntries(byDeviceType.map((row) => [row.device_type ?? "unknown", row._count._all])),
      },
    });
  }

  async getRetention(_req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const policy = await getActiveRetentionPolicy(actor.businessSlug);
    respond.success(res, { data: policy });
  }

  async updateRetention(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const body = res.locals.validatedBody as ReturnType<typeof retentionPolicySchema.parse>;
    const policy = await upsertRetentionPolicy(actor, body, req);
    respond.success(res, { data: policy });
  }

  async getLegalHolds(_req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const holds = await listLegalHolds(actor);
    respond.success(res, { data: holds });
  }

  async createLegalHold(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const body = res.locals.validatedBody as ReturnType<typeof legalHoldCreateSchema.parse>;
    const hold = await placeLegalHold(actor, body, req);
    respond.created(res, { data: hold });
  }

  async releaseHold(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const holdSlug = String(req.params.holdSlug ?? "");
    const released = await releaseLegalHold(actor, holdSlug, req);
    respond.success(res, { data: released });
  }

  async getArchives(_req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const batches = await listArchiveBatches(actor.businessSlug);
    respond.success(res, { data: batches });
  }

  async createArchive(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const body = res.locals.validatedBody as ReturnType<typeof archiveBatchCreateSchema.parse>;
    const batch = await createArchiveBatch(actor, body, req);
    respond.created(res, { data: batch });
  }

  async getExports(_req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const jobs = await listAuditExports(actor);
    respond.success(res, { data: jobs });
  }

  async createExport(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const body = res.locals.validatedBody as ReturnType<typeof auditExportCreateSchema.parse>;
    const result = await createAuditExport(actor, body, req);
    respond.created(res, { data: result });
  }

  async downloadExport(req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const exportSlug = String(req.params.exportSlug ?? "");
    const file = await downloadAuditExport(actor, exportSlug, req);
    res.setHeader("Content-Type", file.format === "csv" ? "text/csv; charset=utf-8" : "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${file.slug}.${file.format}"`);
    res.status(200).send(file.content);
  }

  async retentionDryRun(_req: Request, res: Response) {
    const actor = res.locals.actor as StaffSession;
    const evaluation = await evaluateBusinessRetention(actor.businessSlug);
    respond.success(res, { data: evaluation });
  }
}

const auditController = new AuditController();
export default auditController;
