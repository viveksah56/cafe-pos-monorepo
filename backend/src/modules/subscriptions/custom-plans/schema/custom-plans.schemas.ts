import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";
import { intervalSchema, planSlugSchema, planVersionSchema, supportLevelSchema } from "../../schema/subscriptions.schemas.js";

export const customPlanRequestCreateSchema = z.strictObject({
  contactEmail: z.string().trim().email().max(160).optional(),
  requestedOutlets: z.number().int().min(1).max(1000).optional(),
  requestedStaff: z.number().int().min(1).max(10000).optional(),
  requestedFeatures: z.array(z.string().trim().min(1).max(60)).max(50).default([]),
  notes: z.string().trim().min(5).max(2000),
});

export const platformCustomPlanCreateSchema = z.strictObject({
  slug: planSlugSchema,
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000),
  supportLevel: supportLevelSchema.default("dedicated"),
  badgeLabel: z.string().trim().max(40).nullable().optional(),
  publishImmediately: z.boolean().default(true),
  businessSlug: slugSchema.optional(),
  requestSlug: slugSchema.optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  notes: z.string().trim().max(500).optional(),
  version: planVersionSchema,
});

export const customPlanAssignSchema = z.strictObject({
  businessSlug: slugSchema,
  requestSlug: slugSchema.optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const customPlanRequestRejectSchema = z.strictObject({
  adminNotes: z.string().trim().min(2).max(1000),
});

export const customPlanOfferAcceptSchema = z.strictObject({
  preferredInterval: intervalSchema.optional(),
});
