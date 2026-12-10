import type { z } from "zod";
import type { billInput } from "../bills/schema/billing.schemas.js";

export type CreateBillInput = z.infer<typeof billInput>;
export type { TaxCalculationLine } from "../taxes/services/tax-calculator.js";
