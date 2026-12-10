import { z } from "zod";
import { paisa, version } from "@/shared/validation/pos.schemas";
import { saleItems } from "@/modules/orders/schema/sales.schemas";

export const guestOrderInputSchema = z.strictObject({
  expectedTotalPaisa: paisa,
  items: saleItems,
});

export const guestLinkInputSchema = z.strictObject({
  expectedVersion: version,
});

export const guestDecisionInputSchema = z.strictObject({
  action: z.enum(["accept", "reject"]),
});
