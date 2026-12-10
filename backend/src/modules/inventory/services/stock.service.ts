import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import { maxPaisa } from "@/shared/validation/pos.schemas";

export async function changeStock(
  db: DatabaseTransaction, stock: { slug: string; quantity: number }, actorSlug: string, change: number, reason: string, ticketSlug?: string,
) {
  const quantity = stock.quantity + change;
  if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > maxPaisa) {
    throw new Problem(409, "STOCK_BALANCE", "An ingredient would go below zero or exceed the stock limit.");
  }
  if (!change) return { slug: stock.slug, quantity };
  const slug = newSlug("movement");
  await db.resource_slugs.create({ data: { slug, kind: "movement" } });
  await db.stock_movements.create({ data: { slug, stock_slug: stock.slug, actor_slug: actorSlug, ticket_slug: ticketSlug, change, reason } });
  return db.stock_items.update({ where: { slug: stock.slug }, data: { quantity, version: { increment: 1 } }, select: { slug: true, quantity: true, version: true } });
}

export async function consumeIngredients(
  db: DatabaseTransaction, outletSlug: string, actorSlug: string,
  lines: { product_slug: string; station_slug: string; quantity: number }[], tickets: { station_slug: string; slug: string }[],
) {
  const recipes = await db.recipes.findMany({
    where: { product_slug: { in: lines.map((line) => line.product_slug) } },
    include: { stock_items: true },
  });
  const byProduct = new Map<string, typeof recipes>();
  for (const recipe of recipes) {
    const group = byProduct.get(recipe.product_slug) ?? [];
    group.push(recipe);
    byProduct.set(recipe.product_slug, group);
  }
  const quantities = new Map(recipes.map(({ stock_items }) => [stock_items.slug, stock_items.quantity]));
  for (const ticket of tickets) {
    const required = new Map<string, number>();
    for (const line of lines) {
      if (line.station_slug !== ticket.station_slug) continue;
      for (const recipe of byProduct.get(line.product_slug) ?? []) {
        if (recipe.stock_items.outlet_slug !== outletSlug) throw new Problem(409, "STOCK_SCOPE", "A recipe refers to an ingredient outside the outlet.");
        required.set(recipe.stock_slug, (required.get(recipe.stock_slug) ?? 0) + recipe.quantity * line.quantity);
      }
    }
    for (const [slug, amount] of required) {
      const saved = await changeStock(db, { slug, quantity: quantities.get(slug)! }, actorSlug, -amount, "Order ingredient usage", ticket.slug);
      quantities.set(slug, saved.quantity);
    }
  }
}

export async function restoreUnusedIngredients(db: DatabaseTransaction, outletSlug: string, actorSlug: string, ticketSlugs: string[]) {
  const entries = await db.stock_movements.findMany({
    where: { ticket_slug: { in: ticketSlugs }, change: { lt: 0 }, stock_items: { outlet_slug: outletSlug } }, orderBy: { slug: "asc" },
  });
  for (const entry of entries) {
    const stock = await db.stock_items.findUniqueOrThrow({ where: { slug: entry.stock_slug, outlet_slug: outletSlug } });
    await changeStock(db, stock, actorSlug, -entry.change, "Voided round ingredient return", entry.ticket_slug ?? undefined);
  }
}
