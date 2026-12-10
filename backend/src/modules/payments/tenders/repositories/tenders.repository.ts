import type { DatabaseTransaction } from "@/infrastructure/database/transactions";

export function findTender(db: DatabaseTransaction, outletSlug: string, slug: string, businessSlug?: string) {
  return db.billing_tenders.findFirst({
    where: {
      slug, outlet_slug: outletSlug, bills: { orders: { outlet_slug: outletSlug } },
      ...(businessSlug ? { outlets: { business_slug: businessSlug } } : {}),
    },
  });
}
