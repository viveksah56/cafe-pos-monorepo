import { z } from "zod";

export const salesReportQuerySchema = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
  export: z.literal("csv").optional(),
});
