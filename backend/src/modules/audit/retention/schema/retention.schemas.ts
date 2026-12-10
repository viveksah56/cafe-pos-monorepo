import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";

export const retentionPolicySchema = z.object({
  activeRetentionDays: z.number().int().min(30).max(3650),
  archiveAfterDays: z.number().int().min(7).max(3650),
  disposalEnabled: z.boolean().default(false),
}).refine((v) => v.archiveAfterDays <= v.activeRetentionDays, {
  message: "archiveAfterDays must be less than or equal to activeRetentionDays",
});

export const legalHoldCreateSchema = z.object({
  outletSlug: slugSchema.optional(),
  reason: z.string().trim().min(5).max(300),
  referenceCode: z.string().trim().min(2).max(80).optional(),
  targetKind: z.string().trim().min(2).max(60).optional(),
  targetSlug: slugSchema.optional(),
});

export const archiveBatchCreateSchema = z.object({
  from: z.iso.datetime(),
  to: z.iso.datetime(),
}).refine((v) => new Date(v.from) <= new Date(v.to), {
  message: "from must be before or equal to to",
});
