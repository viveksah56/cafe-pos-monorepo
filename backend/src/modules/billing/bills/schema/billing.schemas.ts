import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";
import { note, paisa, version } from "@/shared/validation/pos.schemas";
import { saleItems } from "@/modules/orders/schema/sales.schemas";

const allocation = z.strictObject({ lineSlug: slugSchema, quantity: z.number().int().min(1).max(99) });
export const splits = z.array(z.array(allocation).min(1).max(40)).min(1).max(12).optional();
const adjustments = {
  discountPaisa: paisa.optional(), chargePaisa: paisa.optional(), reason: note.optional(),
};
export const billInput = z.strictObject({
  expectedSubtotalPaisa: paisa, ...adjustments, groups: splits,
});
export const newOrderInput = z.strictObject({
  expectedSubtotalPaisa: paisa, ...adjustments, items: saleItems,
  channel: z.enum(["counter", "takeaway"]).optional(),
  heldOrderSlug: slugSchema.optional(),
  groups: z.array(z.array(z.strictObject({ itemIndex: z.number().int().min(0).max(39), quantity: allocation.shape.quantity })).min(1).max(40)).min(1).max(12).optional(),
});
export const issueInput = z.strictObject({ expectedVersion: version });
