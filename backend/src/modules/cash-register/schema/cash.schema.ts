import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";
import { note, paisa, version } from "@/shared/validation/pos.schemas";

export const cashReversalSchema = z.strictObject({
  drawerSlug: slugSchema,
  expectedVersion: version,
  reason: note,
});

export const cashAdjustmentSchema = z.strictObject({
  expectedVersion: version,
  direction: z.enum(["in", "out"]),
  amountPaisa: paisa.min(1),
  reason: note,
});

export const cashTenderSchema = z.strictObject({
  drawerSlug: slugSchema,
  tenderedPaisa: paisa,
});
