import { z } from "zod";
import { validationError } from "@/error/validation.error";

export const slugSchema = z.string().min(3).max(80).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/);
export const displayNameSchema = z.string().trim().min(1).max(160);
export function parseInput<T>(schema: z.ZodType<T>, input: unknown, title = "Invalid request data"): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw validationError(parsed.error, title);
  return parsed.data;
}

export const idempotencySchema = z.string().min(8).max(128).regex(/^[!-~]+$/);
export const distinctSlugs = (max = 200) => z.array(slugSchema).max(max)
  .refine((slugs) => new Set(slugs).size === slugs.length);
