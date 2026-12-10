import { z } from "zod";
import { displayNameSchema, slugSchema } from "@/shared/validation/input";
import { note, paisa, version } from "@/shared/validation/pos.schemas";

export const stockInputSchema = z.strictObject({
  name: displayNameSchema,
  unit: displayNameSchema.max(24),
  threshold: paisa,
});

export const stockAdjustmentSchema = z.strictObject({
  expectedVersion: version,
  action: z.enum(["count", "receive", "waste"]),
  quantity: paisa,
  reason: note,
});

export const recipeInputSchema = z.strictObject({
  ingredients: z.array(z.strictObject({ stockSlug: slugSchema, quantity: paisa.min(1) })).max(30),
});
