import type { z } from "zod";
import type { recipeInputSchema, stockAdjustmentSchema, stockInputSchema } from "../schema/stock.schema.js";

export type CreateStockItemInput = z.infer<typeof stockInputSchema>;
export type AdjustStockInput = z.infer<typeof stockAdjustmentSchema>;
export type ReplaceRecipeInput = z.infer<typeof recipeInputSchema>;
