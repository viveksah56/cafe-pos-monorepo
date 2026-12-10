import { newSlug } from "@/shared/resources/slug";
import { supplierInputSchema } from "@/modules/suppliers/schema/suppliers.schemas";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import type { z } from "zod";

export async function createSupplier(db: DatabaseTransaction, outletSlug: string, input: z.infer<typeof supplierInputSchema>) {
  const slug = newSlug("supplier");
  await db.resource_slugs.create({ data: { slug, kind: "supplier" } });
  return db.suppliers.create({ data: { ...input, slug, outlet_slug: outletSlug }, select: { slug: true } });
}
