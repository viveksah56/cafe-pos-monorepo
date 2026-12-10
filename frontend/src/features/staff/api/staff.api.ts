import type { ApiSuccessResponse, CursorPage } from "@/shared/api";
import { api } from "@/lib/api";

export const staffService = {
  async listPage<T>(path: string, cursor: string | null, signal?: AbortSignal) {
    const response = await api.get<CursorPage<T, { capabilities?: string[] }>>(path, {
      params: { cursor, limit: 50 },
      signal,
    });
    return response.data;
  },

  async runCommand(params: {
    path: string;
    method?: "post" | "patch" | "put";
    body: unknown;
    csrfToken: string;
    idempotencyKey: string;
  }) {
    const response = await api.request<ApiSuccessResponse<{ inviteToken?: string; resetToken?: string; expiresAt?: string }>>({
      url: params.path,
      method: params.method ?? "post",
      data: params.body,
      headers: {
        "X-CSRF-Token": params.csrfToken,
        "Idempotency-Key": params.idempotencyKey,
      },
    });
    return response.data;
  },

  redeemToken(invitation: boolean, body: Record<string, string>) {
    return api.post(invitation ? "/staff/invitations/accept" : "/auth/password/reset", body);
  },
};
