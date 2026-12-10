import { prisma } from "../../../../infrastructure/database/client.js";
import type { StaffSession } from "@/modules/auth/services/session.service";

export type OutletSummaryRow = {
  outletSlug: string;
  name: string;
  receipts: number;
  billedPaisa: number;
  cashPaisa: number;
  electronicPaisa: number;
  refundedPaisa: number;
  netCollectedPaisa: number;
  depositedPaisa: number;
};

export async function getOutletSummary(actor: StaffSession, from: Date, to: Date): Promise<OutletSummaryRow[]> {
  const rows = await prisma.$queryRaw<{
    outlet_slug: string; name: string; receipts: bigint; billed: bigint; cash: bigint; electronic: bigint; refunded: bigint; deposited: bigint;
  }[]>`
    WITH scope AS (
      SELECT o.slug, o.name FROM outlets o JOIN resource_slugs r ON r.slug = o.slug
      WHERE o.business_slug = ${actor.businessSlug} AND o.slug = ANY(${actor.outletSlugs}::text[]) AND r.archived_at IS NULL
    ), receipts AS (
      SELECT o.outlet_slug AS slug, count(*) AS count, sum(i.total_paisa) AS billed,
        coalesce(sum(i.total_paisa) FILTER (WHERE i.bill_slug IS NULL), 0) AS legacy_cash
      FROM invoices i JOIN orders o ON o.slug = i.order_slug JOIN scope s ON s.slug = o.outlet_slug
      LEFT JOIN drawers d ON d.slug = i.drawer_slug
      WHERE coalesce(i.outlet_date, d.business_date) BETWEEN ${from}::date AND ${to}::date GROUP BY o.outlet_slug
    ), tenders AS (
      SELECT t.outlet_slug AS slug, coalesce(sum(t.amount_paisa) FILTER (WHERE t.method = 'cash'), 0) AS cash,
        coalesce(sum(t.amount_paisa) FILTER (WHERE t.method <> 'cash'), 0) AS electronic
      FROM billing_tenders t JOIN scope s ON s.slug = t.outlet_slug
      WHERE t.status = 'confirmed' AND t.business_date BETWEEN ${from}::date AND ${to}::date GROUP BY t.outlet_slug
    ), refunds AS (
      SELECT slug, sum(amount)::bigint AS refunded FROM (
        SELECT b.outlet_slug AS slug, b.amount_paisa AS amount
        FROM billing_refunds b JOIN scope s ON s.slug = b.outlet_slug
        WHERE b.business_date BETWEEN ${from}::date AND ${to}::date
        UNION ALL
        SELECT r.outlet_slug, -m.amount_paisa FROM drawer_movements m JOIN drawers d ON d.slug = m.drawer_slug
        JOIN registers r ON r.slug = d.register_slug JOIN scope s ON s.slug = r.outlet_slug
        WHERE m.invoice_slug IS NOT NULL AND d.business_date BETWEEN ${from}::date AND ${to}::date
      ) movements GROUP BY slug
    ), settlements AS (
      SELECT b.outlet_slug AS slug, sum(b.net_paisa) AS deposited FROM billing_settlements b JOIN scope s ON s.slug = b.outlet_slug
      WHERE b.settlement_date BETWEEN ${from}::date AND ${to}::date GROUP BY b.outlet_slug
    )
    SELECT scope.slug AS outlet_slug, scope.name, coalesce(receipts.count, 0) AS receipts, coalesce(receipts.billed, 0) AS billed,
      coalesce(receipts.legacy_cash, 0) + coalesce(tenders.cash, 0) AS cash, coalesce(tenders.electronic, 0) AS electronic,
      coalesce(refunds.refunded, 0) AS refunded, coalesce(settlements.deposited, 0) AS deposited
    FROM scope LEFT JOIN receipts USING (slug) LEFT JOIN tenders USING (slug) LEFT JOIN refunds USING (slug)
      LEFT JOIN settlements USING (slug) ORDER BY scope.name, scope.slug
  `;

  return rows.map((row) => ({
    outletSlug: row.outlet_slug,
    name: row.name,
    receipts: Number(row.receipts),
    billedPaisa: Number(row.billed),
    cashPaisa: Number(row.cash),
    electronicPaisa: Number(row.electronic),
    refundedPaisa: Number(row.refunded),
    netCollectedPaisa: Number(row.cash + row.electronic - row.refunded),
    depositedPaisa: Number(row.deposited),
  }));
}

export function formatOutletSummaryCsv(data: OutletSummaryRow[]): string {
  const cell = (value: string) => '"' + (/^[\s=+@-]/.test(value) ? "'" : "") + value.replaceAll('"', '""') + '"';
  return [
    "outlet_slug,outlet,receipts,billed_paisa,cash_paisa,electronic_paisa,refunded_paisa,net_collected_paisa,deposited_paisa",
    ...data.map((row) => [
      row.outletSlug, cell(row.name), row.receipts, row.billedPaisa, row.cashPaisa, row.electronicPaisa,
      row.refundedPaisa, row.netCollectedPaisa, row.depositedPaisa,
    ].join(",")),
  ].join("\r\n");
}
