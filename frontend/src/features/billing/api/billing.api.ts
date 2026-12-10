import type { ApiSuccessResponse, CursorPage } from "@/shared/api";
import { api } from "@/lib/api";

export const billingService = {
  async listBills<T>(outlet: string, queryString: string, signal?: AbortSignal) {
    const response = await api.get<CursorPage<T>>(
      `/outlets/${encodeURIComponent(outlet)}/billing/bills?${queryString}`,
      { signal },
    );
    return response.data;
  },

  async getBill<T>(outlet: string, billSlug: string, signal?: AbortSignal) {
    const response = await api.get<ApiSuccessResponse<T>>(
      `/outlets/${encodeURIComponent(outlet)}/billing/bills/${encodeURIComponent(billSlug)}`,
      { signal },
    );
    return response.data.data;
  },

  async getReceipt<T>(outlet: string, receiptSlug: string, signal?: AbortSignal) {
    const response = await api.get<ApiSuccessResponse<T>>(
      `/outlets/${encodeURIComponent(outlet)}/counter/receipts/${encodeURIComponent(receiptSlug)}`,
      { signal },
    );
    return response.data.data;
  },
};
