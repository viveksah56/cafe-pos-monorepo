import { prisma } from "../../../../infrastructure/database/client.js";

export type RetentionEvaluation = {
  businessSlug: string;
  disposalAllowed: boolean;
  blockedReason: string | null;
  eligibleCount: number;
};

export async function evaluateBusinessRetention(businessSlug: string, now = new Date()): Promise<RetentionEvaluation> {
  const policy = await prisma.audit_retention_policies.findFirst({
    where: { business_slug: businessSlug },
    orderBy: { version: "desc" },
  });
  if (!policy || !policy.disposal_enabled) {
    return {
      businessSlug,
      disposalAllowed: false,
      blockedReason: "DISPOSAL_DISABLED_BY_POLICY",
      eligibleCount: 0,
    };
  }
  const activeHold = await prisma.audit_legal_holds.findFirst({
    where: { business_slug: businessSlug, active: true },
    select: { slug: true },
  });
  if (activeHold) {
    return {
      businessSlug,
      disposalAllowed: false,
      blockedReason: "ACTIVE_LEGAL_HOLD",
      eligibleCount: 0,
    };
  }
  const cutoff = new Date(now.getTime() - policy.active_retention_days * 24 * 60 * 60 * 1000);
  const eligibleCount = await prisma.audit_logs.count({
    where: { business_slug: businessSlug, created_at: { lt: cutoff } },
  });
  return {
    businessSlug,
    disposalAllowed: true,
    blockedReason: null,
    eligibleCount,
  };
}
