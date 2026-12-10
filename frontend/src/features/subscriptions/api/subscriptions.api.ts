import { api } from "@/lib/api";
import type { ApiSuccessResponse } from "@/shared/api";
import type { Session } from "@/features/auth/types/session.types";

export const subscriptionAccountPath = (slug: string) => `/businesses/${encodeURIComponent(slug)}/subscription`;
export const publicPlanPath = "/subscription-plans";

export const subscriptionsService = {
  async read<T>(path: string, signal?: AbortSignal) {
    return (await api.get<ApiSuccessResponse<T>>(path, { signal })).data.data;
  },
  async page<T>(path: string, cursor?: string, signal?: AbortSignal) {
    const { data } = await api.get<ApiSuccessResponse<T[]>>(path, { signal, params: { limit: 30, cursor } });
    const page = data.meta.pagination;
    return { rows: data.data, next: page && "nextCursor" in page ? page.nextCursor ?? undefined : undefined };
  },
  async write<T>(session: Session, path: string, body: unknown, method: "post" | "patch", idempotencyKey: string) {
    return (await api.request<ApiSuccessResponse<T>>({
      url: path, method, data: body, headers: { "X-CSRF-Token": session.csrfToken, "Idempotency-Key": idempotencyKey },
    })).data.data;
  },
};
