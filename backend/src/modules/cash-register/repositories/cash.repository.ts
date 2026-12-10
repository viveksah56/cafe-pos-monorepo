import { prisma } from "@/infrastructure/database/client";

export function readDaybook(outletSlug: string, day: string, electronic: boolean) {
  return prisma.$queryRaw<{ method: string; confirmed: bigint; pending: bigint; refunds: bigint; payments: bigint }[]>`
    SELECT method, SUM(confirmed)::bigint AS confirmed, SUM(pending)::bigint AS pending,
           SUM(refunds)::bigint AS refunds, SUM(payments)::bigint AS payments
    FROM (
      SELECT 'cash'::text AS method, i.total_paisa AS confirmed, 0 AS pending, 0 AS refunds, 1 AS payments
      FROM invoices i JOIN drawers d ON d.slug = i.drawer_slug JOIN registers r ON r.slug = d.register_slug
      WHERE r.outlet_slug = ${outletSlug} AND d.business_date = ${day}::date AND i.bill_slug IS NULL
      UNION ALL
      SELECT method, CASE WHEN status = 'confirmed' THEN amount_paisa ELSE 0 END,
             CASE WHEN status = 'pending' THEN amount_paisa ELSE 0 END, 0,
             CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END
      FROM billing_tenders WHERE outlet_slug = ${outletSlug} AND business_date = ${day}::date
        AND status IN ('pending','confirmed') AND (method = 'cash' OR ${electronic})
      UNION ALL
      SELECT 'cash', 0, 0, -m.amount_paisa, 0
      FROM drawer_movements m JOIN drawers d ON d.slug = m.drawer_slug JOIN registers r ON r.slug = d.register_slug
      WHERE r.outlet_slug = ${outletSlug} AND d.business_date = ${day}::date AND m.invoice_slug IS NOT NULL
      UNION ALL
      SELECT method, 0, 0, amount_paisa, 0
      FROM billing_refunds WHERE outlet_slug = ${outletSlug} AND business_date = ${day}::date
        AND (method = 'cash' OR ${electronic})
    ) AS movements GROUP BY method ORDER BY method
  `;
}

export function listDrawerHistory(outletSlug: string, registerSlug?: string) {
  return prisma.drawers.findMany({
    where: { registers: { outlet_slug: outletSlug, slug: registerSlug } },
    orderBy: [{ opened_at: "desc" }, { slug: "desc" }],
    take: registerSlug ? 1 : 50,
    include: { registers: { select: { name: true } }, drawer_movements: { orderBy: { created_at: "desc" }, take: 50 } },
  });
}
