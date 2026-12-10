import { prisma } from "@/infrastructure/database/client";
import { rolePresets } from "@/modules/access-control/services/roles";

export function listRoles(businessSlug: string, after: string | undefined, limit: number) {
  return prisma.roles.findMany({
    where: {
      slug: { gt: after },
      resource_slugs: { archived_at: null },
      OR: [{ business_slug: businessSlug }, { business_slug: null, slug: { in: Object.keys(rolePresets) } }],
    },
    include: { resource_slugs: true },
    orderBy: { slug: "asc" },
    take: limit + 1,
  });
}
