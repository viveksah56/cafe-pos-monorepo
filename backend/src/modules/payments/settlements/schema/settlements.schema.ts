import { z } from "zod";
import { SETTLEMENT_METHODS } from "@/modules/payments/services/payments.constants";
import { distinctSlugs } from "@/shared/validation/input";
import { paisa } from "@/shared/validation/pos.schemas";

export const settlementMethodSchema = z.enum(SETTLEMENT_METHODS);

export const settlementInputSchema = z.strictObject({
  method: settlementMethodSchema,
  depositReference: z.string().trim().min(1).max(100),
  settlementDate: z.iso.date(),
  tenderSlugs: distinctSlugs(100).refine((rows) => rows.length > 0),
  refundSlugs: distinctSlugs(100).optional(),
  feePaisa: paisa,
  netPaisa: paisa,
});
