import { prisma } from "@/infrastructure/database/client";

export function listSuppliers(outletSlug: string) {
  return prisma.suppliers.findMany({
    where: { outlet_slug: outletSlug, resource_slugs: { archived_at: null } },
    orderBy: [{ name: "asc" }, { slug: "asc" }],
    select: { slug: true, name: true, contact: true },
  });
}
