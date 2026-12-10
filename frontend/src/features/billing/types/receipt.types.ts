import type { PaymentMethod } from "@/config/constants";
import type { Line } from "@/features/orders/types/line.types";

export type ReceiptTender = { slug: string; method: PaymentMethod; amountPaisa: number; reference: string | null };

export type ReceiptRefund = { slug: string; method: ReceiptTender["method"]; amountPaisa: number; tenderSlug: string | null; reason: string; createdAt: string };

export type Receipt = {
  slug: string; number: string; orderNumber: string; outletName: string; businessDate: string;
  totalPaisa: number; tenderedPaisa: number; refunded: boolean; changePaisa: number;
  billSlug?: string | null; subtotalPaisa?: number; discountPaisa?: number; chargePaisa?: number; refundedPaisa?: number;
  tenders?: ReceiptTender[]; refunds?: ReceiptRefund[]; items: (Line & { unitPaisa: number })[];
};
