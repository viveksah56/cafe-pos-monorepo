import type { z } from "zod";
import type { availabilityInput, productInput } from "../schema/catalog.schemas.js";

export type CreateProductInput = z.infer<typeof productInput>;
export type UpdateProductAvailabilityInput = z.infer<typeof availabilityInput>;
