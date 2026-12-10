import { z } from "zod";

export const emailSchema = z.string().trim().max(254).pipe(z.email()).transform((email) => email.toLowerCase());
export const newPasswordSchema = z.string().min(12).max(512);
