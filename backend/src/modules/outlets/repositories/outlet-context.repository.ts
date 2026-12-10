import { requireApprovedSaleTaxPolicy } from "@/modules/billing/taxes/services/tax-policy";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { Problem } from "@/error/app.error";
import { requireSaleCurrency } from "@/shared/money/currency";

export async function readOutlet(db: DatabaseTransaction, outletSlug: string, businessSlug: string) {
  const outlet = await db.outlets.findFirst({
    where: { slug: outletSlug, business_slug: businessSlug, resource_slugs: { archived_at: null } },
    select: { name: true, time_zone: true, currency: true, tax_enabled: true },
  });
  if (!outlet) throw new Problem(404, "OUTLET_NOT_FOUND", "Outlet not found");
  return outlet;
}

export async function ensureOutletCanCharge(db: DatabaseTransaction, outletSlug: string) {
  const outlet = await db.outlets.findUniqueOrThrow({
    where: { slug: outletSlug },
    select: { currency: true, tax_enabled: true },
  });
  requireSaleCurrency(outlet.currency);
  requireApprovedSaleTaxPolicy(outlet.tax_enabled);
}
