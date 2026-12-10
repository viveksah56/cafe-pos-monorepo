import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";

export const loyaltyProgramSchema = z.object({
  name: z.string().trim().min(2).max(100),
  earnPoints: z.number().int().min(1).max(10000),
  earnPerAmountPaisa: z.number().int().min(100).max(10_000_000),
  redeemPoints: z.number().int().min(1).max(100000),
  rewardAmountPaisa: z.number().int().min(100).max(10_000_000),
  enabled: z.boolean().default(true),
});

export const loyaltyEarnSchema = z.object({
  customerSlug: slugSchema,
  billSlug: slugSchema,
  eligibleAmountPaisa: z.number().int().min(0),
});

export const loyaltyRedeemSchema = z.object({
  customerSlug: slugSchema,
  billSlug: slugSchema,
  points: z.number().int().min(1),
});
