import type { Receipt } from "@/features/billing/types/receipt.types";

export type FiscalDocument = {
  slug: string;
  kind: "invoice" | "credit_note";
  number: string;
  date: string;
  status: "queued" | "sending" | "acknowledged" | "review";
  cbmsCode: number | null;
  receipt: string;
  taxablePaisa: number;
  vatPaisa: number;
  exemptPaisa: number;
  submittedAt: string | null;
};

export type FiscalPreview = {
  integrity: "matched" | "requires_review";
  slug: string;
  kind: FiscalDocument["kind"];
  number: string;
  date: string;
  fiscalYear: string;
  createdAt: string;
  preparedBy: string;
  issuer: { name: string; outlet: string; pan: string; timeZone: string; header: string | null; footer: string | null };
  buyer: { name: string; pan: string | null };
  totals: { taxablePaisa: number; vatPaisa: number; exemptPaisa: number; totalPaisa: number };
  cbms: { status: FiscalDocument["status"]; code: number | null; submittedAt: string | null };
  receipt: Receipt & { issuedAt: string };
  original: { slug: string; number: string; date: string } | null;
  refund: { slug: string; method: string; reason: string; amountPaisa: number } | null;
  referenceCode: string;
};
