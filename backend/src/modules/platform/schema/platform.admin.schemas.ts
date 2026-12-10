import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";
import { maxPaisa } from "@/shared/money/arithmetic";

export const couponCreateSchema = z.strictObject({
  code: z.string().trim().min(3).max(40).regex(/^[A-Z0-9_-]+$/),
  discountType: z.enum(["percentage", "fixed_minor"]),
  discountValue: z.number().int().positive().max(maxPaisa),
  maxRedemptions: z.number().int().positive().max(1_000_000).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export const supportTicketCreateSchema = z.strictObject({
  businessSlug: slugSchema,
  subject: z.string().trim().min(3).max(160),
  category: z.enum(["general", "billing", "technical", "fiscal", "onboarding"]).default("general"),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  message: z.string().trim().min(3).max(2000),
});

export const supportTicketUpdateSchema = z.strictObject({
  status: z.enum(["open", "assigned", "in_progress", "waiting_for_customer", "resolved", "closed"]).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
  assignedTo: slugSchema.nullable().optional(),
});

export const supportMessageCreateSchema = z.strictObject({
  body: z.string().trim().min(1).max(2000),
  isInternal: z.boolean().default(false),
});

export const announcementCreateSchema = z.strictObject({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(5).max(4000),
  severity: z.enum(["info", "warning", "incident", "maintenance"]).default("info"),
  targetScope: z.enum(["all", "owners", "trialing"]).default("all"),
  expiresAt: z.string().datetime().nullable().optional(),
});

export const platformSettingUpdateSchema = z.strictObject({
  key: z.string().trim().min(2).max(80),
  value: z.record(z.string(), z.unknown()),
});

export const featureFlagUpdateSchema = z.strictObject({
  enabled: z.boolean(),
  description: z.string().trim().max(400).optional(),
  rolloutScope: z.enum(["global", "pilot", "disabled"]).optional(),
});

export const adminReasonSchema = z.strictObject({
  reason: z.string().trim().min(2).max(500),
});
