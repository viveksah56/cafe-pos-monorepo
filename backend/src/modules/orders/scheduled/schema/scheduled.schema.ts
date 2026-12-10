import { z } from "zod";
import { displayNameSchema, slugSchema } from "@/shared/validation/input";
import { note, paisa, version } from "@/shared/validation/pos.schemas";
import { saleItems } from "@/modules/orders/schema/sales.schemas";

export const scheduleInputSchema = z.strictObject({
  channel: z.enum(["takeaway", "delivery"]),
  customerName: displayNameSchema,
  contact: z.string().trim().min(3).max(80),
  address: note.optional(),
  scheduledAt: z.iso.datetime({ offset: true }),
  expectedTotalPaisa: paisa,
  items: saleItems,
  heldOrderSlug: slugSchema.optional(),
}).refine((input) => (input.channel === "delivery") === Boolean(input.address), {
  message: "A delivery address is required for delivery only.",
});

export const scheduleActionSchema = z.strictObject({
  action: z.enum(["dispatch", "cancel", "complete"]),
  expectedVersion: version,
});
