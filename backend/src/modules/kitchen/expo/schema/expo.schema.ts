import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";
import { version } from "@/shared/validation/pos.schemas";

export const expoHandoffSchema = z.strictObject({
  tickets: z.array(z.strictObject({ slug: slugSchema, version })).min(1).max(40),
});
