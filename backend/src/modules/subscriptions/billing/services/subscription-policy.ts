import { env } from "@/config/env";
import type { PlatformInvoicePolicy } from "./subscription-pricing.js";

export { invoiceAmounts, type PlatformInvoicePolicy } from "./subscription-pricing.js";

export function invoicePolicy(): PlatformInvoicePolicy | null {
  if (!env.PLATFORM_SUBSCRIPTION_POLICY_REF || env.PLATFORM_SUBSCRIPTION_TAX_BPS === undefined) return null;
  return { reference: env.PLATFORM_SUBSCRIPTION_POLICY_REF, taxBasisPoints: env.PLATFORM_SUBSCRIPTION_TAX_BPS };
}
