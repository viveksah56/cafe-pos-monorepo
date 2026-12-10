import type { z } from "zod";
import type { createOutletSchema, outletPageParamsSchema, updateOutletSchema } from "../schema/outlets.schema.js";

export type OutletPageParams = z.infer<typeof outletPageParamsSchema>;
export type CreateOutletInput = z.infer<typeof createOutletSchema>;
export type UpdateOutletInput = z.infer<typeof updateOutletSchema>;
