import { z } from "zod";
import { version } from "@/shared/validation/pos.schemas";

export const ticketInput = z.strictObject({
  expectedVersion: version,
  action: z.enum(["start", "mark_ready", "handoff"]),
});
