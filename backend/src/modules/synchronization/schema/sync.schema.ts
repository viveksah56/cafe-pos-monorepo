import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";

export const submitSyncOperationsSchema = z.object({
  deviceSlug: slugSchema,
  allowOfflineCashSale: z.boolean().optional(),
  operations: z
    .array(
      z.object({
        operationId: z.string().trim().min(3).max(80),
        operationType: z.string().trim().min(2).max(60),
        baseVersion: z.number().int().min(0).optional(),
        expectedTotalPaisa: z.number().int().min(0).optional(),
        actualTotalPaisa: z.number().int().min(0).optional(),
        payload: z.record(z.string(), z.unknown()).optional(),
      }),
    )
    .min(1)
    .max(50),
});

export const resolveSyncConflictSchema = z.object({
  status: z.enum(["resolved", "discarded"]),
  resolutionNote: z.string().trim().min(3).max(200),
});
