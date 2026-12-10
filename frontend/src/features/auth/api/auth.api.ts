import type { ApiSuccessResponse } from "@/shared/api";
import type { SignInCredentials } from "@/features/auth/types/credentials.types";
import type { RegisterTenantInput } from "@/features/auth/types/credentials.types";
import { api,hasStatus } from "@/lib/api";
import type { Session } from "@/features/auth/types/session.types";

export const authService = {
  async getSession(signal?: AbortSignal): Promise<Session | null> {
    try {
      const result = await api.get<ApiSuccessResponse<Session>>("/auth/session", { signal });
      return result.data.data;
    } catch (error) {
      if (hasStatus(error, 401)) return null;
      throw error;
    }
  },

  async login(credentials: SignInCredentials): Promise<Session> {
    const result = await api.post<ApiSuccessResponse<Session>>("/auth/login", credentials);
    return result.data.data;
  },

  async registerTenant(input: RegisterTenantInput): Promise<Session> {
    const result = await api.post<ApiSuccessResponse<Session>>("/auth/register", input);
    return result.data.data;
  },

  async logout(csrfToken: string): Promise<void> {
    try {
      await api.post("/auth/logout", undefined, {
        headers: { "X-CSRF-Token": csrfToken },
      });
    } catch (error) {
      if (!hasStatus(error, 401)) throw error;
    }
  },

  async enrollMfa(): Promise<{ manualKey: string; otpauthUri: string }> {
    const result = await api.post<ApiSuccessResponse<{ manualKey: string; otpauthUri: string }>>("/auth/mfa/enroll");
    return result.data.data;
  },

  async activateMfa(code: string): Promise<{ recoveryCodes: string[] }> {
    const result = await api.post<ApiSuccessResponse<{ recoveryCodes: string[] }>>("/auth/mfa/activate", { code });
    return result.data.data;
  },
};
