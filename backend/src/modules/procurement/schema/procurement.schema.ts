import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";
import { note, paisa, version } from "@/shared/validation/pos.schemas";

export const purchaseInputSchema = z.strictObject({
  supplierSlug: slugSchema,
  note: note.optional(),
  lines: z.array(z.strictObject({ stockSlug: slugSchema, quantity: paisa.min(1), costPaisa: paisa })).min(1).max(30),
});

export const purchaseDecisionSchema = z.discriminatedUnion("action", [
  z.strictObject({ expectedVersion: version, action: z.enum(["approve", "cancel"]) }),
  z.strictObject({
    expectedVersion: version,
    action: z.literal("receive"),
    lines: z.array(z.strictObject({ stockSlug: slugSchema, quantity: paisa.min(1) })).min(1).max(30).optional(),
  }),
]);
