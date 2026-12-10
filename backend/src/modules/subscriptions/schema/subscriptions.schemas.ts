import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";
import { maxPaisa } from "@/shared/money/arithmetic";

export const intervalSchema = z.enum(["monthly", "quarterly", "yearly"]);
export const planTypeSchema = z.enum(["free", "standard", "enterprise", "custom"]);
export const planStatusSchema = z.enum(["draft", "published", "archived"]);
export const planVisibilitySchema = z.enum(["public", "private"]);
export const supportLevelSchema = z.enum(["community", "standard", "priority", "dedicated"]);

export const planSlugSchema = z.string().min(3).max(80).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
export const planSelectionSchema = z.strictObject({ priceSlug: slugSchema });
export const registrationSubscriptionSchema = planSelectionSchema.extend({ startTrial: z.boolean().default(false) });

export const planLimitInputSchema = z.strictObject({
  key: z.string().regex(/^[a-z][A-Za-z0-9_.-]{0,49}$/),
  quota: z.number().int().nonnegative().max(maxPaisa).nullable(),
  enforced: z.boolean().default(true),
});

export const planVersionSchema = z.strictObject({
  trialDays: z.number().int().min(0).max(366),
  graceDays: z.number().int().min(0).max(366),
  notes: z.string().trim().max(500).nullable().optional(),
  prices: z.array(z.strictObject({
    interval: intervalSchema,
    amountMinor: z.number().int().nonnegative().max(maxPaisa),
  })).min(1).max(3).refine(
    (prices) => new Set(prices.map((p) => p.interval)).size === prices.length,
    "Use each billing interval once",
  ),
  features: z.array(z.strictObject({
    key: z.string().regex(/^[a-z][A-Za-z0-9_.-]{0,49}$/),
    enabled: z.boolean(),
    limit: z.number().int().nonnegative().max(maxPaisa).nullable(),
  })).max(100).refine(
    (features) => new Set(features.map((f) => f.key)).size === features.length,
    "Use each feature key once",
  ),
  limits: z.array(planLimitInputSchema).max(20).optional(),
});

const planMetadata = z.strictObject({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000),
  active: z.boolean().optional(),
  planType: planTypeSchema.optional(),
  status: planStatusSchema.optional(),
  visibility: planVisibilitySchema.optional(),
  isRecommended: z.boolean().optional(),
  displayOrder: z.number().int().min(0).max(10000).optional(),
  badgeLabel: z.string().trim().max(40).nullable().optional(),
  iconName: z.string().trim().max(40).nullable().optional(),
  accentColor: z.string().trim().max(40).nullable().optional(),
  supportLevel: supportLevelSchema.optional(),
  isQuoteBased: z.boolean().optional(),
});

export const planCreateSchema = planMetadata.extend({
  slug: planSlugSchema,
  version: planVersionSchema,
});

export const planUpdateSchema = planMetadata.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one field to update",
);

export const planDuplicateSchema = z.strictObject({
  newSlug: planSlugSchema,
  name: z.string().trim().min(2).max(100).optional(),
  visibility: planVisibilitySchema.optional(),
  planType: planTypeSchema.optional(),
});

export const noSubscriptionBody = z.strictObject({});
