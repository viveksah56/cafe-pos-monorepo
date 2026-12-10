import { z } from "zod";
import { displayNameSchema } from "@/shared/validation/input";

export const registerInputSchema = z.strictObject({ name: displayNameSchema });
export const stationInputSchema = registerInputSchema.extend({ kind: z.enum(["bar", "kitchen"]) });
