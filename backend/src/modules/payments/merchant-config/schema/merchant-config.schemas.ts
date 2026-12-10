import { z } from "zod";
import { GATEWAY_MODES } from "@/modules/payments/services/payments.constants";

export const gatewayConfigInput = z.strictObject({
  mode: z.enum(GATEWAY_MODES),
  enabled: z.boolean().default(true),
  merchantId: z.string().trim().min(2).max(120),
  secretKey: z.string().trim().min(6).max(256).optional(),
});
