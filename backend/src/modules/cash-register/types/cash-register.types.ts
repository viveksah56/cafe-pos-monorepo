import type { z } from "zod";
import type { cashAdjustmentSchema, cashReversalSchema, cashTenderSchema } from "../schema/cash.schema.js";
import type { closeInput, openInput } from "../schema/register.schemas.js";

export type OpenDrawerInput = z.infer<typeof openInput>;
export type CloseDrawerInput = z.infer<typeof closeInput>;
export type CashAdjustmentInput = z.infer<typeof cashAdjustmentSchema>;
export type CashReversalInput = z.infer<typeof cashReversalSchema>;
export type CashTenderInput = z.infer<typeof cashTenderSchema>;
