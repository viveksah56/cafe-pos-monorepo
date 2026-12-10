import { Problem } from "@/error/index";
import type { DatabaseTransaction } from "@/infrastructure/database/transactions";
import { fiscalSnapshotRequired } from "@/modules/billing/taxes/services/tax-policy";

export async function beginSubmission(db: DatabaseTransaction, outletSlug: string, slug: string): Promise<never> {
  const doc = await db.fiscal_documents.findFirst({
    where: { slug, outlet_slug: outletSlug, invoices: { orders: { outlet_slug: outletSlug } } },
    select: { slug: true },
  });
  if (!doc) throw new Problem(404, "FISCAL_NOT_FOUND", "Fiscal document not found.");
  throw fiscalSnapshotRequired();
}
