import { z } from "zod";
import { displayNameSchema } from "@/shared/validation/input";
import { timeZoneSchema } from "@/modules/tenants/services/tenant.service";
import { currencySchema, saleCurrency } from "@/shared/money/currency";

import { optionalText } from "@/shared/validation/pos.schemas";

export const outletPageParamsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().min(1).max(2048).optional(),
  compact: z.literal("true").optional(),
});

const outletSettingsFields = {
  name: displayNameSchema,
  timeZone: timeZoneSchema,
  currency: currencySchema,
  taxEnabled: z.boolean(),
  taxLabel: z.string().trim().min(1).max(32),
  taxRateBps: z.number().int().min(0).max(10000),
  taxInclusive: z.boolean(),
  taxId: optionalText(64),
  receiptHeader: optionalText(240),
  receiptFooter: optionalText(240),
  receiptShowTaxId: z.boolean(),
};

export const createOutletSchema = z.strictObject({
  name: outletSettingsFields.name,
  timeZone: outletSettingsFields.timeZone.default("Asia/Kathmandu"),
  currency: outletSettingsFields.currency.default(saleCurrency),
  taxEnabled: outletSettingsFields.taxEnabled.default(false),
  taxLabel: outletSettingsFields.taxLabel.default("VAT"),
  taxRateBps: outletSettingsFields.taxRateBps.default(0),
  taxInclusive: outletSettingsFields.taxInclusive.default(true),
  taxId: outletSettingsFields.taxId,
  receiptHeader: outletSettingsFields.receiptHeader,
  receiptFooter: outletSettingsFields.receiptFooter,
  receiptShowTaxId: outletSettingsFields.receiptShowTaxId.default(false),
  seedDefaults: z.boolean().default(true),
});

export const updateOutletSchema = z.strictObject({
  name: outletSettingsFields.name.optional(),
  timeZone: outletSettingsFields.timeZone.optional(),
  currency: outletSettingsFields.currency.optional(),
  taxEnabled: outletSettingsFields.taxEnabled.optional(),
  taxLabel: outletSettingsFields.taxLabel.optional(),
  taxRateBps: outletSettingsFields.taxRateBps.optional(),
  taxInclusive: outletSettingsFields.taxInclusive.optional(),
  taxId: outletSettingsFields.taxId,
  receiptHeader: outletSettingsFields.receiptHeader,
  receiptFooter: outletSettingsFields.receiptFooter,
  receiptShowTaxId: outletSettingsFields.receiptShowTaxId.optional(),
}).refine((value) => Object.keys(value).length > 0, "At least one field is required");
