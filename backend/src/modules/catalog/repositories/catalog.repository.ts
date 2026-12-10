import { prisma } from "@/infrastructure/database/client";
import { menuWhere, productSelect } from "@/modules/catalog/services/catalog.service";

export function queryOutletMenu(outletSlug: string, includeUnavailable: boolean) {
  return prisma.products.findMany({
    where: { ...menuWhere(outletSlug), ...(includeUnavailable ? {} : { available: true }) },
    select: productSelect,
    orderBy: [{ category: "asc" }, { name: "asc" }, { slug: "asc" }],
  });
}
