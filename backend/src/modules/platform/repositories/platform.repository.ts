import { prisma } from "@/infrastructure/database/client";

export async function readPlatformOverview(options: { limit?: number; cursor?: string } = {}) {
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 100), 1), 200);
  const [businesses, outlets, users, activeUsers, openDrawers, activeOrders, invoices, auditCount, deniedAuditCount] = await Promise.all([
    prisma.businesses.findMany({
      select: {
        slug: true,
        name: true,
        tagline: true,
        support_email: true,
        resource_slugs: { select: { allocated_at: true, archived_at: true } },
        _count: { select: { outlets: true, users: true } },
      },
      orderBy: [{ name: "asc" }, { slug: "asc" }],
      ...(options.cursor ? { cursor: { slug: options.cursor }, skip: 1 } : {}),
      take: limit,
    }),
    prisma.outlets.count({ where: { resource_slugs: { archived_at: null } } }),
    prisma.users.count(),
    prisma.users.count({ where: { active: true, removed_at: null } }),
    prisma.drawers.count({ where: { status: { not: "closed" } } }),
    prisma.orders.count({ where: { status: "accepted" } }),
    prisma.invoices.aggregate({ _count: { _all: true }, _sum: { total_paisa: true } }),
    prisma.audit_logs.count(),
    prisma.audit_logs.count({ where: { outcome: "denied" } }),
  ]);
  return { businesses, outlets, users, activeUsers, openDrawers, activeOrders, invoices, auditCount, deniedAuditCount };
}
