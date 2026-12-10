import { z } from "zod";

import { maxPaisa } from "@/shared/money/arithmetic";

export { maxPaisa };

export const paisa = z.number().int().min(0).max(maxPaisa);

export const version = z.number().int().min(1).max(maxPaisa);

export const note = z.string().trim().min(1).max(500);

export const optionalText = (max: number) =>
  z.string().trim().max(max).transform((value) => value === "" ? null : value).nullable().optional();
