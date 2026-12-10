import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type InvoiceRow = { slug: string; invoiceNumber: string; businessName: string; status: string; purpose: string; totalMinor: number; dueAt: string | null; paidAt: string | null };
export type PaymentRow = { slug: string; invoiceSlug: string; businessSlug: string; provider: string; status: string; amountMinor: number; createdAt: string };
export type CouponRow = { slug: string; code: string; discountType: string; discountValue: number; active: boolean; redemptionCount: number; maxRedemptions: number | null };

export const platformFinanceService = {
  async listInvoices(signal?: AbortSignal): Promise<InvoiceRow[]> {
    const res = await api.get<ApiSuccessResponse<InvoiceRow[]>>("/platform/invoices", { signal });
    return res.data.data;
  },

  async listSubscriptionPayments(signal?: AbortSignal): Promise<PaymentRow[]> {
    const res = await api.get<ApiSuccessResponse<PaymentRow[]>>("/platform/subscription-payments", { signal });
    return res.data.data;
  },

  async listCoupons(signal?: AbortSignal): Promise<CouponRow[]> {
    const res = await api.get<ApiSuccessResponse<CouponRow[]>>("/platform/coupons", { signal });
    return res.data.data;
  },

  async createCoupon(body: { code: string; discountType: string; discountValue: number }): Promise<void> {
    await api.post("/platform/coupons", body, { headers: { "Idempotency-Key": crypto.randomUUID() } });
  },

  async deactivateCoupon(slug: string): Promise<void> {
    await api.post(`/platform/coupons/${slug}/deactivate`, {}, { headers: { "Idempotency-Key": crypto.randomUUID() } });
  },
};
