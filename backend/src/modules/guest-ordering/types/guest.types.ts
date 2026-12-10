import type { z } from "zod";
import type { guestDecisionInputSchema, guestLinkInputSchema, guestOrderInputSchema } from "../schema/guest.schema.js";

export type GuestOrderInput = z.infer<typeof guestOrderInputSchema>;
export type GuestLinkInput = z.infer<typeof guestLinkInputSchema>;
export type GuestDecisionInput = z.infer<typeof guestDecisionInputSchema>;
