import { prisma } from "@/infrastructure/database/client";

export function transferBusinessScope(businessSlug: string) {
  const stockScope = { outlets: { business_slug: businessSlug } };
  return { source: stockScope, destination: stockScope };
}

export function listStockTransfers(businessSlug: string, outletSlug: string) {
  const scope = { OR: [{ source: { outlet_slug: outletSlug } }, { destination: { outlet_slug: outletSlug } }] };
  const item = { name: true, unit: true, outlet_slug: true, outlets: { select: { name: true } } } as const;
  return prisma.stock_transfers.findMany({
    where: { ...scope, ...transferBusinessScope(businessSlug) },
    orderBy: [{ created_at: "desc" }, { slug: "desc" }],
    take: 100,
    include: { source: { select: item }, destination: { select: item } },
  });
}
