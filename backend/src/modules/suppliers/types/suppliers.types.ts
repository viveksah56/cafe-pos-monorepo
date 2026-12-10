import type { z } from "zod";
import type { supplierInputSchema } from "../schema/suppliers.schemas.js";

export type CreateSupplierInput = z.infer<typeof supplierInputSchema>;
