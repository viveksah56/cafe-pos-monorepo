import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";
import type { CheckoutPayload,CustomerCheckout } from "@/features/payments/types/checkout.types";
import type { PaymentMethod } from "@/features/billing/types/billing.types";

export const paymentService = {
  async loadTenderCheckout(outlet: string, slug: string, method: PaymentMethod, csrfToken: string, signal?: AbortSignal) {
    const path = `/outlets/${encodeURIComponent(outlet)}/billing/tenders/${encodeURIComponent(slug)}/checkout`;
    const response = method === "esewa"
      ? await api.get<ApiSuccessResponse<CheckoutPayload>>(path, { signal })
      : await api.post<ApiSuccessResponse<CheckoutPayload>>(path, undefined, {
        signal,
        headers: { "X-CSRF-Token": csrfToken },
      });
    return response.data.data;
  },

  async getCustomerCheckout(token: string, signal?: AbortSignal) {
    const response = await api.get<ApiSuccessResponse<CustomerCheckout>>("/payments/checkout", {
      headers: { Authorization: "Bearer " + token }, signal,
    });
    return response.data.data;
  },
};
