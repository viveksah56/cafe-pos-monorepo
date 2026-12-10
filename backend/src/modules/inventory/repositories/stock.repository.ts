import { menuWhere } from "@/modules/catalog/services/catalog.service";
import { prisma } from "@/infrastructure/database/client";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { Problem } from "@/error/app.error";

export async function scopedStock(db: DatabaseTransaction, outletSlug: string, slug: string) {
  const stock = await db.stock_items.findFirst({ where: { slug, outlet_slug: outletSlug, resource_slugs: { archived_at: null } } });
  if (!stock) throw new Problem(404, "STOCK_NOT_FOUND", "Stock item not found.");
  return stock;
}

export function listStockItems(outletSlug: string) {
  return prisma.stock_items.findMany({
    where: { outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
    select: { slug: true, name: true, unit: true, quantity: true, threshold: true, version: true },
    orderBy: [{ name: "asc" }, { slug: "asc" }],
  });
}

export function listStockMovements(stockSlug: string) {
  return prisma.stock_movements.findMany({
    where: { stock_slug: stockSlug },
    orderBy: [{ created_at: "desc" }, { slug: "desc" }],
    take: 100,
  });
}

export function listStockRecipes(outletSlug: string) {
  return prisma.products.findMany({
    where: menuWhere(outletSlug),
    orderBy: [{ name: "asc" }, { slug: "asc" }],
    select: { slug: true, name: true, recipes: { select: { stock_slug: true, quantity: true }, orderBy: { stock_slug: "asc" } } },
  });
}
