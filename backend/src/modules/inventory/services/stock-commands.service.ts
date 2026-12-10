import { scopedStock } from "@/modules/inventory/repositories/stock.repository";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { requirePermission } from "@/modules/access-control/services/auth-policy";
import { menuWhere } from "@/modules/catalog/services/catalog.service";
import { recipeInputSchema, stockAdjustmentSchema, stockInputSchema } from "@/modules/inventory/schema/stock.schema";
import { changeStock } from "@/modules/inventory/services/stock.service";
import type { StaffSession } from "@/modules/auth/services/session.service";
import type { z } from "zod";

export async function createStockItem(db: DatabaseTransaction, outletSlug: string, input: z.infer<typeof stockInputSchema>) {
  const slug = newSlug("stock");
  await db.resource_slugs.create({ data: { slug, kind: "stock" } });
  return db.stock_items.create({ data: { slug, outlet_slug: outletSlug, ...input, quantity: 0 }, select: { slug: true } });
}

export async function adjustStock(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, slug: string, input: z.infer<typeof stockAdjustmentSchema>) {
  const stock = await scopedStock(db, outletSlug, slug);
  if (stock.version !== input.expectedVersion) throw new Problem(409, "STOCK_CHANGED", "Stock changed. Refresh before posting another movement.");
  if (input.action !== "count" && !input.quantity) throw new Problem(400, "INVALID_STOCK_QUANTITY", "Enter a positive quantity.");
  const delta = { count: input.quantity - stock.quantity, receive: input.quantity, waste: -input.quantity };
  return changeStock(db, stock, actor.userSlug, delta[input.action], input.action + ": " + input.reason);
}

export async function replaceRecipe(db: DatabaseTransaction, actor: StaffSession, outletSlug: string, productSlug: string, input: z.infer<typeof recipeInputSchema>) {
  requirePermission(actor, "stock.view");
  const product = await db.products.findFirst({ where: { ...menuWhere(outletSlug), slug: productSlug }, select: { slug: true } });
  if (!product) throw new Problem(404, "PRODUCT_NOT_FOUND", "Menu item not found.");
  const slugs = input.ingredients.map((item) => item.stockSlug);
  const count = await db.stock_items.count({ where: { slug: { in: slugs }, outlet_slug: outletSlug, resource_slugs: { archived_at: null } } });
  if (count !== slugs.length) throw new Problem(400, "INVALID_INGREDIENTS", "Choose each ingredient once from this outlet.");
  await db.recipes.deleteMany({ where: { product_slug: productSlug } });
  await db.recipes.createMany({ data: input.ingredients.map((item) => ({ product_slug: productSlug, stock_slug: item.stockSlug, quantity: item.quantity })) });
  return { slug: productSlug, ingredients: input.ingredients };
}
