import type { z } from "zod";
import type { purchaseDecisionSchema, purchaseInputSchema } from "../schema/procurement.schema.js";

export type CreatePurchaseOrderInput = z.infer<typeof purchaseInputSchema>;
export type AdvancePurchaseOrderInput = z.infer<typeof purchaseDecisionSchema>;
