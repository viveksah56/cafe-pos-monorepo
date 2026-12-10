import type { z } from "zod";
import type { businessUpdateSchema } from "../schema/business.schemas.js";

export type UpdateBusinessInput = z.infer<typeof businessUpdateSchema>;
