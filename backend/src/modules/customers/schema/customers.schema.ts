import { z } from "zod";

export const createCustomerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(5).max(30).optional(),
  email: z.email().optional(),
  marketingOptIn: z.boolean().optional(),
});
