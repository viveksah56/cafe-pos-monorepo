import { z } from "zod";
import { emailSchema, newPasswordSchema } from "@/modules/auth/services/auth-input";
import { tokenSchema } from "@/shared/security/tokens";
import { tenantRegistrationSchema } from "@/modules/tenants/services/tenant.service";

export { tenantRegistrationSchema };

export const credentialsSchema = z.object({
  identifier: emailSchema,
  password: z.string().min(1).max(512),
  rememberDevice: z.boolean().optional(),
});

export const passwordChangeSchema = z.strictObject({
  currentPassword: z.string().min(1).max(512),
  newPassword: newPasswordSchema,
});

export const passwordResetSchema = z.strictObject({
  resetToken: tokenSchema,
  newPassword: newPasswordSchema,
});
