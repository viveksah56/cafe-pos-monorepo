import { z } from "zod";
import { displayNameSchema } from "@/shared/validation/input";
import { saleItems } from "@/modules/orders/schema/sales.schemas";

export const holdInputSchema = z.strictObject({
  name: displayNameSchema,
  items: saleItems,
});
