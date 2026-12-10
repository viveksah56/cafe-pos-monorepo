import { z } from "zod";
import { AUDIT_ACTOR_TYPES, AUDIT_OUTCOMES } from "@/modules/audit/services/audit.constants";
import { slugSchema } from "@/shared/validation/input";

export const auditQuerySchema = z.object({
  outletSlug: slugSchema.optional(),
  action: z.string().trim().min(1).max(80).optional(),
  outcome: z.enum(AUDIT_OUTCOMES).optional(),
  actorType: z.enum(AUDIT_ACTOR_TYPES).optional(),
  q: z.string().trim().max(120).optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  cursor: z.string().optional(),
  limit: z.string().optional(),
});

export const auditSummaryQuerySchema = z.object({
  outletSlug: slugSchema.optional(),
});
