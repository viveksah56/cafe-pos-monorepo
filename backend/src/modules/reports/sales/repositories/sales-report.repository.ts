import { prisma } from "@/infrastructure/database/client";

export function readCashSales(outletSlug: string, start: Date, end: Date) {
  return prisma.$queryRaw<{ day: string; sales: bigint; count: bigint; refunds: bigint }[]>`
    SELECT day::date::text AS day, sum(sales)::bigint AS sales, sum(count)::bigint AS count, sum(refunds)::bigint AS refunds
    FROM (
      SELECT d.business_date AS day, sum(i.total_paisa) AS sales, count(*) AS count, 0::bigint AS refunds
      FROM invoices i JOIN drawers d ON d.slug = i.drawer_slug JOIN registers r ON r.slug = d.register_slug
      WHERE r.outlet_slug = ${outletSlug} AND d.business_date BETWEEN ${start}::date AND ${end}::date
      GROUP BY d.business_date
      UNION ALL
      SELECT d.business_date AS day, 0::bigint AS sales, 0::bigint AS count, sum(-m.amount_paisa) AS refunds
      FROM drawer_movements m JOIN drawers d ON d.slug = m.drawer_slug JOIN registers r ON r.slug = d.register_slug
      WHERE r.outlet_slug = ${outletSlug} AND m.invoice_slug IS NOT NULL AND d.business_date BETWEEN ${start}::date AND ${end}::date
      GROUP BY d.business_date
      UNION ALL
      SELECT business_date AS day, sum(amount_paisa), 0::bigint, 0::bigint
      FROM billing_tenders WHERE outlet_slug = ${outletSlug} AND method = 'cash' AND status = 'confirmed'
        AND business_date BETWEEN ${start}::date AND ${end}::date GROUP BY business_date
      UNION ALL
      SELECT business_date AS day, 0::bigint, 0::bigint, sum(amount_paisa)
      FROM billing_refunds WHERE outlet_slug = ${outletSlug} AND method = 'cash'
        AND business_date BETWEEN ${start}::date AND ${end}::date GROUP BY business_date
      UNION ALL
      SELECT i.outlet_date AS day, 0::bigint, count(*), 0::bigint
      FROM invoices i JOIN orders o ON o.slug = i.order_slug
      WHERE o.outlet_slug = ${outletSlug} AND i.outlet_date BETWEEN ${start}::date AND ${end}::date
        AND EXISTS (SELECT 1 FROM billing_tenders t WHERE t.bill_slug = i.bill_slug AND t.method = 'cash' AND t.status = 'confirmed')
      GROUP BY i.outlet_date
    ) activity GROUP BY day ORDER BY day DESC
  `;
}
