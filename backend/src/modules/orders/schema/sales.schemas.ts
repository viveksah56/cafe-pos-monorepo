import { z } from "zod";
import { distinctSlugs, slugSchema } from "@/shared/validation/input";
import { note, paisa } from "@/shared/validation/pos.schemas";

const orderItem = z.strictObject({
  productSlug: slugSchema,
  variantSlug: slugSchema.optional(),
  modifierOptionSlugs: distinctSlugs(25).default([]),
  quantity: z.number().int().min(1).max(99),
  notes: note.optional(),
});

export const saleItems = z.array(orderItem).min(1).max(40);

export const saleInput = z.strictObject({
  drawerSlug: slugSchema,
  heldOrderSlug: slugSchema.optional(),
  channel: z.enum(["counter", "takeaway"]).optional(),
  expectedTotalPaisa: paisa,
  tenderedPaisa: paisa,
  items: saleItems,
});
