import type { z } from "zod";
import type { deviceExchangeSchema, deviceInputSchema } from "../schema/device.schema.js";

export type CreateDeviceInput = z.infer<typeof deviceInputSchema>;
export type ExchangeDeviceInput = z.infer<typeof deviceExchangeSchema>;
