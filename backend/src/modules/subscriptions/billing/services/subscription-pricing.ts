import { checkedPaisa, minorUnits } from "@/shared/money/arithmetic";

export type PlatformInvoicePolicy = { reference: string; taxBasisPoints: number };

export function invoiceAmounts(subtotal: number, policy: PlatformInvoicePolicy) {
  if (!Number.isInteger(policy.taxBasisPoints) || policy.taxBasisPoints < 0 || policy.taxBasisPoints > 10000) {
    throw new Error("Invalid platform invoice tax configuration");
  }
  const amount = minorUnits(subtotal);
  const tax = (amount * BigInt(policy.taxBasisPoints) + 5000n) / 10000n;
  return { subtotalMinor: subtotal, taxMinor: checkedPaisa(tax), totalMinor: checkedPaisa(amount + tax) };
}
