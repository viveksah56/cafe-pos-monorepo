import type { z } from "zod";
import type { ticketInput } from "../schema/prep.schemas.js";

export type AdvanceTicketInput = z.infer<typeof ticketInput>;
