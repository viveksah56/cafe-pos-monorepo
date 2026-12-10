import {
GATEWAY_PROVIDERS,
PAYMENT_METHOD_LABELS,
type GatewayMode,
type GatewayProvider,
type PaymentMethod,
} from "@/config/constants";
import type { Line } from "@/features/orders/types/line.types";

export const gatewayProviders = GATEWAY_PROVIDERS;
export type { GatewayMode, GatewayProvider, PaymentMethod };

export const tenderLabel = PAYMENT_METHOD_LABELS;

export function isGatewayMethod(method: PaymentMethod): method is GatewayProvider {
  return (gatewayProviders as readonly string[]).includes(method);
}

import type { PaymentStatus } from "@/features/payments/types/payment-recovery.types";

export type Tender = {
  slug: string;
  method: PaymentMethod;
  status: "confirmed" | "pending" | "failed";
  paymentStatus?: PaymentStatus;
  reviewReason?: string | null;
  amountPaisa: number;
  changePaisa: number;
  reference: string | null;
};

export type Bill = {
  slug: string;
  orderSlug: string;
  orderNumber: string;
  position: number;
  channel: string;
  version: number;
  subtotalPaisa: number;
  discountPaisa: number;
  chargePaisa: number;
  totalPaisa: number;
  collectedPaisa: number;
  remainingPaisa: number;
  availablePaisa: number;
  pendingPaisa: number;
  receipt: { slug: string; number: string } | null;
  tenders: Tender[];
  items: (Omit<Line, "slug"> & { lineSlug: string; unitPaisa: number })[];
};

export type BillSummary = Omit<Bill, "tenders" | "items">;

export type BillOrder = {
  slug: string;
  number: string;
  status: string;
  subtotalPaisa: number;
  billSlugs: string[];
  legacyReceiptSlug: string | null;
  items: (Line & { unitPaisa: number })[];
};

export type BillResult = { orderSlug: string; billSlugs: string[] };
