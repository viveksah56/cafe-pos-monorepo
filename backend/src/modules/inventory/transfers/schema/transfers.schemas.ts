import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";
import { paisa, version } from "@/shared/validation/pos.schemas";

export const transferInputSchema = z.strictObject({
  sourceSlug: slugSchema,
  destinationSlug: slugSchema,
  quantity: paisa.min(1),
});

export const transferDecisionSchema = z.strictObject({
  expectedVersion: version,
  action: z.enum(["dispatch", "receive", "cancel"]),
});
