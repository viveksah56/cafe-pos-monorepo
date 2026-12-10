import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export const guestService = {
  async getGuestMenu<T>(token: string, signal?: AbortSignal): Promise<T> {
    const response = await api.get<ApiSuccessResponse<T>>("/guest/table/menu", {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
    return response.data.data;
  },

  async submitGuestOrder(
    token: string,
    payload: unknown,
    idempotencyKey: string,
  ): Promise<{ trackingToken: string }> {
    const response = await api.post<ApiSuccessResponse<{ trackingToken: string }>>(
      "/guest/table/orders",
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Idempotency-Key": idempotencyKey,
        },
      },
    );
    return response.data.data;
  },

  async getGuestTracking<T>(token: string, signal?: AbortSignal): Promise<T> {
    const response = await api.get<ApiSuccessResponse<T>>("/guest/table/tracking", {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
    return response.data.data;
  },
};
