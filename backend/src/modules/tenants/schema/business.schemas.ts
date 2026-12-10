import { z } from "zod";
import { displayNameSchema } from "@/shared/validation/input";
import { emailSchema } from "@/modules/auth/services/auth-input";
import { optionalText } from "@/shared/validation/pos.schemas";

const hexColorSchema = z.string().trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .refine((v) => v === null || /^#[0-9a-fA-F]{6}$/.test(v), "Accent color must be a 6-digit hex color")
  .optional();

const optionalUrlSchema = z.string().trim()
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .refine((v) => {
    if (v === null) return true;
    try {
      const parsed = new URL(v);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "URL must start with http:// or https://")
  .optional();

const optionalEmailSchema = z.union([
  z.literal("").transform(() => null),
  z.null(),
  emailSchema,
]).optional();

export const businessUpdateSchema = z.strictObject({
  name: displayNameSchema.optional(),
  tagline: optionalText(160),
  logoUrl: optionalUrlSchema,
  accentColor: hexColorSchema,
  supportEmail: optionalEmailSchema,
  supportPhone: optionalText(40),
  websiteUrl: optionalUrlSchema,
}).refine((value) => Object.keys(value).length > 0, "At least one field is required");
