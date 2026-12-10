import { prisma } from "@/infrastructure/database/client";

export function listFiscalDocuments(outletSlug: string) {
  return prisma.fiscal_documents.findMany({
    where: { outlet_slug: outletSlug, invoices: { orders: { outlet_slug: outletSlug } } },
    orderBy: [{ created_at: "desc" }, { slug: "desc" }],
    take: 100,
    select: {
      slug: true, kind: true, document_number: true, document_date: true, status: true, cbms_code: true,
      taxable_paisa: true, vat_paisa: true, exempt_paisa: true, submitted_at: true,
      invoices: { select: { number: true } },
    },
  });
}
