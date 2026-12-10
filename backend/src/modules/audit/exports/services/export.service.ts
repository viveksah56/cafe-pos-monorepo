import { createHash } from "node:crypto";
import type { Request } from "express";
import { prisma } from "../../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { requireOutlet } from "@/modules/access-control/services/auth-policy";
import { recordAudit, redactAuditValue, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { auditExportCreateSchema } from "@/modules/audit/exports/schema/export.schemas";

export function sanitizeCsvCell(value: string): string {
  const safe = /^[=+@\-\s]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function createAuditExport(
  actor: StaffSession,
  input: ReturnType<typeof auditExportCreateSchema.parse>,
  req?: Request,
) {
  if (input.outletSlug) requireOutlet(actor, input.outletSlug);
  const where = {
    business_slug: actor.businessSlug,
    ...(input.outletSlug
      ? { outlet_slug: input.outletSlug }
      : actor.roleSlug === "role-owner"
        ? {}
        : { OR: [{ outlet_slug: null }, { outlet_slug: { in: actor.outletSlugs } }] }),
    ...(input.outcome ? { outcome: input.outcome } : {}),
    ...(input.actorType ? { actor_type: input.actorType } : {}),
    ...((input.from || input.to)
      ? {
        created_at: {
          ...(input.from ? { gte: new Date(input.from) } : {}),
          ...(input.to ? { lte: new Date(input.to) } : {}),
        },
      }
      : {}),
  };

  const rows = await prisma.audit_logs.findMany({
    where,
    orderBy: [{ created_at: "desc" }, { slug: "desc" }],
    take: 1000,
  });

  const records = rows.map((row) => ({
    slug: row.slug,
    outletSlug: row.outlet_slug,
    actorType: row.actor_type,
    actorUserSlug: row.actor_user_slug,
    actorEmail: row.actor_email,
    actorRoleSlug: row.actor_role_slug,
    action: row.action,
    outcome: row.outcome,
    targetKind: row.target_kind,
    targetSlug: row.target_slug,
    requestRef: row.request_ref,
    metadata: redactAuditValue(row.metadata),
    createdAt: row.created_at.toISOString(),
  }));

  const payload = input.format === "csv"
    ? [
      ["Slug", "Outlet", "ActorType", "ActorEmail", "Action", "Outcome", "TargetKind", "TargetSlug", "CreatedAt"]
        .map(sanitizeCsvCell)
        .join(","),
      ...records.map((r) =>
        [
          r.slug,
          r.outletSlug ?? "",
          r.actorType,
          r.actorEmail ?? "",
          r.action,
          r.outcome,
          r.targetKind ?? "",
          r.targetSlug ?? "",
          r.createdAt,
        ].map(sanitizeCsvCell).join(","),
      ),
    ].join("\n")
    : JSON.stringify({ records }, null, 2);

  const checksum = createHash("sha256").update(payload).digest("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const job = await prisma.$transaction(async (tx) => {
    const created = await tx.audit_export_jobs.create({
      data: {
        slug: newSlug("aexp"),
        business_slug: actor.businessSlug,
        outlet_slug: input.outletSlug ?? null,
        requested_by_user_slug: actor.userSlug,
        format: input.format,
        filters_json: input,
        record_count: records.length,
        checksum_sha256: checksum,
        status: "completed",
        expires_at: expiresAt,
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      outletSlug: input.outletSlug ?? null,
      action: "audit.export.created",
      requiredPermission: "reports.export",
      outcome: "success",
      targetKind: "audit_export_job",
      targetSlug: created.slug,
      req,
      metadata: { format: input.format, recordCount: records.length, checksumSha256: checksum },
    });
    return created;
  });

  return {
    slug: job.slug,
    format: job.format,
    recordCount: job.record_count,
    checksumSha256: job.checksum_sha256,
    expiresAt: job.expires_at.toISOString(),
    content: payload,
  };
}

export async function listAuditExports(actor: StaffSession) {
  const rows = await prisma.audit_export_jobs.findMany({
    where: {
      business_slug: actor.businessSlug,
      ...(actor.roleSlug === "role-owner"
        ? {}
        : { OR: [{ outlet_slug: null }, { outlet_slug: { in: actor.outletSlugs } }] }),
    },
    orderBy: { created_at: "desc" },
    take: 50,
  });
  return rows.map((row) => ({
    slug: row.slug,
    outletSlug: row.outlet_slug,
    format: row.format,
    recordCount: row.record_count,
    checksumSha256: row.checksum_sha256,
    status: row.expires_at < new Date() ? "expired" : row.status,
    expiresAt: row.expires_at.toISOString(),
    createdAt: row.created_at.toISOString(),
  }));
}

export async function downloadAuditExport(actor: StaffSession, exportSlug: string, req?: Request) {
  const job = await prisma.audit_export_jobs.findFirst({
    where: { slug: exportSlug, business_slug: actor.businessSlug },
  });
  if (!job) {
    throw new Problem(404, "AUDIT_EXPORT_NOT_FOUND", "Audit export job not found.");
  }
  if (job.outlet_slug) requireOutlet(actor, job.outlet_slug);
  if (job.status === "expired" || job.expires_at < new Date()) {
    throw new Problem(410, "AUDIT_EXPORT_EXPIRED", "This audit export has expired.");
  }

  const filters = (job.filters_json ?? {}) as Record<string, unknown>;
  const where = {
    business_slug: actor.businessSlug,
    ...(job.outlet_slug
      ? { outlet_slug: job.outlet_slug }
      : actor.roleSlug === "role-owner"
        ? {}
        : { OR: [{ outlet_slug: null }, { outlet_slug: { in: actor.outletSlugs } }] }),
    ...(typeof filters.outcome === "string" ? { outcome: filters.outcome } : {}),
    ...(typeof filters.actorType === "string" ? { actor_type: filters.actorType } : {}),
    created_at: { lte: job.created_at },
  };
  const rows = await prisma.audit_logs.findMany({
    where,
    orderBy: [{ created_at: "desc" }, { slug: "desc" }],
    take: 1000,
  });

  await recordAudit(prisma, {
    ...staffAuditActor(actor),
    outletSlug: job.outlet_slug,
    action: "audit.export.downloaded",
    requiredPermission: "reports.export",
    outcome: "success",
    targetKind: "audit_export_job",
    targetSlug: job.slug,
    req,
  });

  const records = rows.map((row) => ({
    slug: row.slug,
    outletSlug: row.outlet_slug,
    actorType: row.actor_type,
    actorEmail: row.actor_email,
    action: row.action,
    outcome: row.outcome,
    targetKind: row.target_kind,
    targetSlug: row.target_slug,
    metadata: redactAuditValue(row.metadata),
    createdAt: row.created_at.toISOString(),
  }));

  const content = job.format === "csv"
    ? [
      ["Slug", "Outlet", "ActorType", "ActorEmail", "Action", "Outcome", "TargetKind", "TargetSlug", "CreatedAt"]
        .map(sanitizeCsvCell)
        .join(","),
      ...records.map((r) =>
        [
          r.slug,
          r.outletSlug ?? "",
          r.actorType,
          r.actorEmail ?? "",
          r.action,
          r.outcome,
          r.targetKind ?? "",
          r.targetSlug ?? "",
          r.createdAt,
        ].map(sanitizeCsvCell).join(","),
      ),
    ].join("\n")
    : JSON.stringify({ records }, null, 2);

  return {
    slug: job.slug,
    format: job.format as "json" | "csv",
    content,
  };
}
