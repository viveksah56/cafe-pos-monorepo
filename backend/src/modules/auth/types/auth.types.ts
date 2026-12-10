import type { z } from "zod";
import type { credentialsSchema, passwordChangeSchema, passwordResetSchema } from "../schema/auth.schema.js";

export type CredentialsInput = z.infer<typeof credentialsSchema>;
export type PasswordChangeInput = z.infer<typeof passwordChangeSchema>;
export type PasswordResetInput = z.infer<typeof passwordResetSchema>;
export type { StaffSession } from "../services/session.service.js";
