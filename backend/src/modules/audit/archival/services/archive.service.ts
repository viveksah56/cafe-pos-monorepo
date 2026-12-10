import { createHash } from "node:crypto";
import type { Request } from "express";
import { prisma } from "../../../../infrastructure/database/client.js";
import { newSlug } from "@/shared/resources/slug";
import type { StaffSession } from "@/modules/auth/services/session.service";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";

export function computeArchiveChecksum(records: { slug: string; action: string; createdAt: string }[]): string {
  const canonical = JSON.stringify(records.map((r) => [r.slug, r.action, r.createdAt]));
  return createHash("sha256").update(canonical).digest("hex");
}

export async function createArchiveBatch(
  actor: StaffSession,
  input: { from: string; to: string },
  req?: Request,
) {
  const fromDate = new Date(input.from);
  const toDate = new Date(input.to);
  return prisma.$transaction(async (tx) => {
    const policy = await tx.audit_retention_policies.findFirst({
      where: { business_slug: actor.businessSlug },
      orderBy: { version: "desc" },
    });
    const rows = await tx.audit_logs.findMany({
      where: {
        business_slug: actor.businessSlug,
        created_at: { gte: fromDate, lte: toDate },
      },
      orderBy: [{ created_at: "asc" }, { slug: "asc" }],
      select: { slug: true, action: true, created_at: true },
    });
    const checksum = computeArchiveChecksum(
      rows.map((r) => ({ slug: r.slug, action: r.action, createdAt: r.created_at.toISOString() })),
    );
    const slug = newSlug("arch");
    const batch = await tx.audit_archive_batches.create({
      data: {
        slug,
        business_slug: actor.businessSlug,
        policy_slug: policy?.slug ?? null,
        from_date: fromDate,
        to_date: toDate,
        record_count: rows.length,
        checksum_sha256: checksum,
        storage_location: `archive://${actor.businessSlug}/${slug}.jsonl`,
        verification_status: "verified",
        verified_at: new Date(),
      },
    });
    await recordAudit(tx, {
      ...staffAuditActor(actor),
      action: "audit.archive.created",
      requiredPermission: "audit.read",
      outcome: "success",
      targetKind: "audit_archive_batch",
      targetSlug: batch.slug,
      req,
      metadata: { recordCount: rows.length, checksumSha256: checksum },
    });
    return {
      slug: batch.slug,
      businessSlug: batch.business_slug,
      fromDate: batch.from_date.toISOString(),
      toDate: batch.to_date.toISOString(),
      recordCount: batch.record_count,
      checksumSha256: batch.checksum_sha256,
      storageLocation: batch.storage_location,
      verificationStatus: batch.verification_status,
      verifiedAt: batch.verified_at?.toISOString() ?? null,
      createdAt: batch.created_at.toISOString(),
    };
  });
}

export async function listArchiveBatches(businessSlug: string) {
  const rows = await prisma.audit_archive_batches.findMany({
    where: { business_slug: businessSlug },
    orderBy: { created_at: "desc" },
    take: 50,
  });
  return rows.map((batch) => ({
    slug: batch.slug,
    businessSlug: batch.business_slug,
    fromDate: batch.from_date.toISOString(),
    toDate: batch.to_date.toISOString(),
    recordCount: batch.record_count,
    checksumSha256: batch.checksum_sha256,
    storageLocation: batch.storage_location,
    verificationStatus: batch.verification_status,
    verifiedAt: batch.verified_at?.toISOString() ?? null,
    createdAt: batch.created_at.toISOString(),
  }));
}
