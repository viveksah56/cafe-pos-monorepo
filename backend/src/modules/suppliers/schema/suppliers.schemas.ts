import { z } from "zod";
import { displayNameSchema } from "@/shared/validation/input";
import { note } from "@/shared/validation/pos.schemas";

export const supplierInputSchema = z.strictObject({
  name: displayNameSchema,
  contact: note.optional(),
});
