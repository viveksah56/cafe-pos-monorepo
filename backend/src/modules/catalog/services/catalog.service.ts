import type { z } from "zod";
import { Problem } from "@/error/index";
import { newSlug } from "@/shared/resources/slug";
import { type DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { Prisma } from "@/prisma/generated/client";
import type { productInput } from "@/modules/catalog/schema/catalog.schemas";

const optionSelect = { slug: true, name: true, price_paisa: true } as const;
export const productSelect = {
  slug: true, name: true, category: true, station_slug: true, price_paisa: true, available: true,
  variants: { where: { resource_slugs: { archived_at: null } }, select: optionSelect, orderBy: [{ name: "asc" }, { slug: "asc" }] },
  modifiers: { where: { resource_slugs: { archived_at: null } }, select: optionSelect, orderBy: [{ name: "asc" }, { slug: "asc" }] },
} satisfies Prisma.productsSelect;

export type MenuProduct = Prisma.productsGetPayload<{ select: typeof productSelect }>;

export function productData(product: MenuProduct) {
  const mapOption = (item: MenuProduct["variants"][number]) => ({ slug: item.slug, name: item.name, pricePaisa: item.price_paisa });
  return {
    slug: product.slug, name: product.name, category: product.category, stationSlug: product.station_slug,
    basePricePaisa: product.price_paisa, available: product.available,
    variants: product.variants.map(mapOption), modifiers: product.modifiers.map(mapOption),
  };
}

export function menuWhere(outletSlug: string): Prisma.productsWhereInput {
  return {
    outlet_slug: outletSlug, resource_slugs: { archived_at: null },
    stations: { outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
  };
}

export async function createProduct(db: DatabaseTransaction, outletSlug: string, input: z.infer<typeof productInput>) {
  const station = await db.stations.findFirst({
    where: { slug: input.stationSlug, outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
    select: { slug: true },
  });
  if (!station) throw new Problem(404, "STATION_NOT_FOUND", "Station not found in this outlet");

  const slug = newSlug("product");
  const variants = input.variants.map(({ name, pricePaisa }) => ({
    slug: newSlug("variant"), name, price_paisa: pricePaisa, product_slug: slug,
  }));
  const modifiers = input.modifiers.map(({ name, pricePaisa }) => ({
    slug: newSlug("option"), name, price_paisa: pricePaisa, product_slug: slug,
  }));
  await db.resource_slugs.createMany({
    data: [
      { slug, kind: "product" },
      ...variants.map(({ slug }) => ({ slug, kind: "variant" })),
      ...modifiers.map(({ slug }) => ({ slug, kind: "option" })),
    ]
  });
  await db.products.create({
    data: {
      slug, outlet_slug: outletSlug, station_slug: station.slug, name: input.name,
      category: input.category, price_paisa: input.basePricePaisa,
    }
  });
  if (variants.length) await db.variants.createMany({ data: variants });
  if (modifiers.length) await db.modifiers.createMany({ data: modifiers });
  return productData(await db.products.findUniqueOrThrow({ where: { slug }, select: productSelect }));
}
