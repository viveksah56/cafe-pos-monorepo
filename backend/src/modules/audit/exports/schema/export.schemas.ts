import { z } from "zod";
import { AUDIT_ACTOR_TYPES, AUDIT_OUTCOMES } from "@/modules/audit/services/audit.constants";
import { slugSchema } from "@/shared/validation/input";

export const auditExportCreateSchema = z.object({
  format: z.enum(["json", "csv"]).default("json"),
  outletSlug: slugSchema.optional(),
  outcome: z.enum(AUDIT_OUTCOMES).optional(),
  actorType: z.enum(AUDIT_ACTOR_TYPES).optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
});
