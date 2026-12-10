import { z } from "zod";
import { displayNameSchema, slugSchema } from "@/shared/validation/input";
import { tokenSchema } from "@/shared/security/tokens";

export const deviceInputSchema = z.strictObject({
  name: displayNameSchema,
  kind: z.enum(["register", "printer", "kds"]),
  stationSlug: slugSchema.optional(),
}).refine(({ kind, stationSlug }) =>
  kind === "kds" ? Boolean(stationSlug) : kind !== "register" || !stationSlug,
);

export const deviceExchangeSchema = z.strictObject({
  enrollmentCode: tokenSchema,
});
