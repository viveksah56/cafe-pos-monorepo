import { prisma } from "../../../../infrastructure/database/client.js";

export async function cleanupExpiredAuditExports(now = new Date()): Promise<number> {
  const result = await prisma.audit_export_jobs.updateMany({
    where: {
      status: { not: "expired" },
      expires_at: { lt: now },
    },
    data: { status: "expired" },
  });
  return result.count;
}
