import { prisma } from "@/infrastructure/database/client";

export function readPendingGuestOrders(outletSlug: string) {
  return prisma.$queryRaw<{ slug: string; table_name: string; total_paisa: number; created_at: Date; items: unknown }[]>`
    SELECT g.slug, t.name AS table_name, g.total_paisa, g.created_at, g.items
    FROM guest_orders g JOIN dining_tables t ON t.slug = g.table_slug
    WHERE t.outlet_slug = ${outletSlug} AND t.menu_token_hash = g.visit_token_hash AND t.party_size > 0 AND g.status = 'submitted'
    ORDER BY g.created_at, g.slug LIMIT 100
  `;
}
