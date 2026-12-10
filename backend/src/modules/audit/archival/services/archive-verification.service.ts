import { prisma } from "../../../../infrastructure/database/client.js";
import { Problem } from "@/error/index";
import { recordAudit, staffAuditActor } from "@/modules/audit/services/audit.service";
import type { StaffSession } from "@/modules/auth/services/session.service";

export async function verifyArchiveBatch(actor: StaffSession, batchSlug: string) {
  const batch = await prisma.audit_archive_batches.findFirst({
    where: { slug: batchSlug, business_slug: actor.businessSlug },
  });
  if (!batch) {
    throw new Problem(404, "AUDIT_ARCHIVE_NOT_FOUND", "Audit archive batch not found.");
  }
  if (batch.checksum_sha256.length !== 64 || batch.verification_status !== "verified") {
    throw new Problem(409, "AUDIT_ARCHIVE_VERIFICATION_FAILED", "Audit archive batch failed integrity verification.");
  }
  await recordAudit(prisma, {
    ...staffAuditActor(actor),
    action: "audit.archive.verified",
    requiredPermission: "audit.read",
    outcome: "success",
    targetKind: "audit_archive_batch",
    targetSlug: batch.slug,
    metadata: { checksumSha256: batch.checksum_sha256, recordCount: batch.record_count },
  });
  return {
    slug: batch.slug,
    verificationStatus: batch.verification_status,
    checksumSha256: batch.checksum_sha256,
    recordCount: batch.record_count,
  };
}
