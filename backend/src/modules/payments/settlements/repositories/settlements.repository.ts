import { settlementOutletScope } from "../services/settlement-scope.js";
import { prisma } from "@/infrastructure/database/client";

export function listSettlements(outletSlug: string) {
  const outlet = settlementOutletScope(outletSlug);
  return prisma.billing_settlements.findMany({
    where: { outlet_slug: outletSlug },
    orderBy: [{ settlement_date: "desc" }, { slug: "desc" }],
    take: 100,
    select: {
      slug: true,
      method: true,
      deposit_reference: true,
      settlement_date: true,
      gross_paisa: true,
      refund_paisa: true,
      fee_paisa: true,
      net_paisa: true,
      _count: {
        select: {
          billing_tenders: { where: outlet.tender },
          billing_refunds: { where: outlet.refund },
        },
      },
    },
  });
}
