import { z } from "zod";
import { displayNameSchema, slugSchema } from "@/shared/validation/input";
import { paisa } from "@/shared/validation/pos.schemas";

const option = z.strictObject({ name: displayNameSchema, pricePaisa: paisa });

export const productInput = z.strictObject({
  name: displayNameSchema, category: displayNameSchema, stationSlug: slugSchema, basePricePaisa: paisa,
  variants: z.array(option).max(25).default([]),
  modifiers: z.array(option).max(25).default([]),
});

export const availabilityInput = z.strictObject({ available: z.boolean() });
