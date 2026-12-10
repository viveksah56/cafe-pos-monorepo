import { maxPaisa } from "@/shared/money/arithmetic";

type TaxTotals = {
  taxable_paisa: number;
  vat_paisa: number;
  exempt_paisa: number;
};

export function fiscalTotal(totals: TaxTotals) {
  return totals.taxable_paisa + totals.vat_paisa + totals.exempt_paisa;
}

export function matchesFiscalValue(totals: TaxTotals, expected: number) {
  return [totals.taxable_paisa, totals.vat_paisa, totals.exempt_paisa, expected]
    .every(value => Number.isSafeInteger(value) && value >= 0 && value <= maxPaisa)
    && fiscalTotal(totals) === expected;
}

export function fitsOriginalFiscalValue(credit: TaxTotals, invoice: TaxTotals & { seller_pan: string },
  sellerPan: string, receiptTotal: number) {
  return invoice.seller_pan === sellerPan && matchesFiscalValue(invoice, receiptTotal) &&
    credit.taxable_paisa <= invoice.taxable_paisa && credit.vat_paisa <= invoice.vat_paisa &&
    credit.exempt_paisa <= invoice.exempt_paisa;
}

export function fiscalDisplayStatus(status: string, code: number | null) {
  return status === "acknowledged" && code !== 200 ? "review" : status;
}
