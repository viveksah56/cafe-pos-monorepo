import type { Request } from "express";
import { prisma } from "../../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import { requireOutlet } from "@/modules/access-control/services/auth-policy";

export const DEFAULT_RETENTION_POLICY = {
  version: 0,
  activeRetentionDays: 365,
  archiveAfterDays: 90,
  disposalEnabled: false,
};

export async function getActiveRetentionPolicy(businessSlug: string) {
  const latest = await prisma.audit_retention_policies.findFirst({
    where: { business_slug: businessSlug },
    orderBy: { version: "desc" },
  });
  if (!latest) {
    return { slug: null, businessSlug, ...DEFAULT_RETENTION_POLICY, createdAt: null };
  }
  return {
    slug: latest.slug,
    businessSlug: latest.business_slug,
    version: latest.version,
    activeRetentionDays: latest.active_retention_days,
    archiveAfterDays: latest.archive_after_days,
    disposalEnabled: latest.disposal_enabled,
    createdAt: latest.created_at.toISOString(),
  };
}

export async function upsertRetentionPolicy(
  actor: StaffSession,
  input: { activeRetentionDays: number; archiveAfterDays: number; disposalEnabled: boolean },
  req?: Request,
) {
  return prisma.$transaction(async (tx) => {
    const latest = await tx.audit_retention_policies.findFirst({
      where: { business_slug: actor.businessSlug },
      orderBy: { version: "desc" },
    });
    const nextVersion = (latest?.version ?? 0) + 1;
    const created = await tx.audit_retention_policies.create({
      data: {
        slug: newSlug("retpol"),
        business_slug: actor.businessSlug,
        version: nextVersion,
        active_retention_days: input.activeRetentionDays,
        archive_after_days: input.archiveAfterDays,
        disposal_enabled: input.disposalEnabled,
        created_by_user_slug: actor.userSlug,
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      action: "audit.retention_policy.updated",
      requiredPermission: "audit.read",
      outcome: "success",
      targetKind: "audit_retention_policy",
      targetSlug: created.slug,
      req,
      metadata: {
        version: nextVersion,
        activeRetentionDays: input.activeRetentionDays,
        archiveAfterDays: input.archiveAfterDays,
        disposalEnabled: input.disposalEnabled,
      },
    });
    return {
      slug: created.slug,
      businessSlug: created.business_slug,
      version: created.version,
      activeRetentionDays: created.active_retention_days,
      archiveAfterDays: created.archive_after_days,
      disposalEnabled: created.disposal_enabled,
      createdAt: created.created_at.toISOString(),
    };
  });
}

export async function listLegalHolds(actor: StaffSession) {
  const rows = await prisma.audit_legal_holds.findMany({
    where: {
      business_slug: actor.businessSlug,
      ...(actor.roleSlug === "role-owner"
        ? {}
        : { OR: [{ outlet_slug: null }, { outlet_slug: { in: actor.outletSlugs } }] }),
    },
    orderBy: { created_at: "desc" },
    take: 100,
  });
  return rows.map((row) => ({
    slug: row.slug,
    businessSlug: row.business_slug,
    outletSlug: row.outlet_slug,
    reason: row.reason,
    referenceCode: row.reference_code,
    targetKind: row.target_kind,
    targetSlug: row.target_slug,
    active: row.active,
    placedByUserSlug: row.placed_by_user_slug,
    releasedByUserSlug: row.released_by_user_slug,
    releasedAt: row.released_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
  }));
}

export async function placeLegalHold(
  actor: StaffSession,
  input: {
    outletSlug?: string;
    reason: string;
    referenceCode?: string;
    targetKind?: string;
    targetSlug?: string;
  },
  req?: Request,
) {
  if (input.outletSlug) requireOutlet(actor, input.outletSlug);
  return prisma.$transaction(async (tx) => {
    const hold = await tx.audit_legal_holds.create({
      data: {
        slug: newSlug("hold"),
        business_slug: actor.businessSlug,
        outlet_slug: input.outletSlug ?? null,
        reason: input.reason,
        reference_code: input.referenceCode ?? null,
        target_kind: input.targetKind ?? null,
        target_slug: input.targetSlug ?? null,
        placed_by_user_slug: actor.userSlug,
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      outletSlug: input.outletSlug ?? null,
      action: "audit.legal_hold.placed",
      requiredPermission: "audit.read",
      outcome: "success",
      targetKind: "audit_legal_hold",
      targetSlug: hold.slug,
      req,
      metadata: { reason: input.reason, referenceCode: input.referenceCode ?? null },
    });
    return {
      slug: hold.slug,
      businessSlug: hold.business_slug,
      outletSlug: hold.outlet_slug,
      reason: hold.reason,
      referenceCode: hold.reference_code,
      targetKind: hold.target_kind,
      targetSlug: hold.target_slug,
      active: hold.active,
      placedByUserSlug: hold.placed_by_user_slug,
      releasedByUserSlug: null,
      releasedAt: null,
      createdAt: hold.created_at.toISOString(),
    };
  });
}

export async function releaseLegalHold(actor: StaffSession, holdSlug: string, req?: Request) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.audit_legal_holds.findFirst({
      where: { slug: holdSlug, business_slug: actor.businessSlug },
    });
    if (!existing) throw new Problem(404, "LEGAL_HOLD_NOT_FOUND", "Legal hold not found.");
    if (existing.outlet_slug) requireOutlet(actor, existing.outlet_slug);
    const updated = await tx.audit_legal_holds.update({
      where: { slug: existing.slug },
      data: { active: false, released_by_user_slug: actor.userSlug, released_at: new Date() },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      outletSlug: existing.outlet_slug,
      action: "audit.legal_hold.released",
      requiredPermission: "audit.read",
      outcome: "success",
      targetKind: "audit_legal_hold",
      targetSlug: existing.slug,
      req,
    });
    return {
      slug: updated.slug,
      active: updated.active,
      releasedAt: updated.released_at?.toISOString() ?? null,
    };
  });
}
