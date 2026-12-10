import type { z } from "zod";
import type { saleInput, saleItems } from "../schema/sales.schemas.js";

export type SaleItemInput = z.infer<typeof saleItems>;
export type CounterSaleInput = z.infer<typeof saleInput>;
