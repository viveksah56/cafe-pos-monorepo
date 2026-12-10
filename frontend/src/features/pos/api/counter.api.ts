import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type CounterMethod = "post" | "patch" | "put";

function outletUrl(outlet: string, endpoint: string) {
  return `/outlets/${encodeURIComponent(outlet)}${endpoint}`;
}

export const counterService = {
  async query<T>(outlet: string, endpoint: string, signal?: AbortSignal): Promise<T> {
    const response = await api.get<ApiSuccessResponse<T>>(outletUrl(outlet, endpoint), { signal });
    return response.data.data;
  },

  async command<T>(params: {
    outlet: string;
    endpoint: string;
    body: unknown;
    method?: CounterMethod;
    csrfToken: string;
    idempotencyKey: string;
  }): Promise<T> {
    const response = await api.request<ApiSuccessResponse<T>>({
      url: outletUrl(params.outlet, params.endpoint),
      method: params.method ?? "post",
      data: params.body,
      headers: {
        "X-CSRF-Token": params.csrfToken,
        "Idempotency-Key": params.idempotencyKey,
      },
    });
    return response.data.data;
  },
};
