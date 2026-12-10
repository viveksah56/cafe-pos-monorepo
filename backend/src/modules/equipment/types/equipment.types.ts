import type { z } from "zod";
import type { registerInputSchema, stationInputSchema } from "../schema/equipment.schema.js";

export type CreateRegisterEquipmentInput = z.infer<typeof registerInputSchema>;
export type CreateStationEquipmentInput = z.infer<typeof stationInputSchema>;
