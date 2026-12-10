import { create } from "zustand";
import type { Session } from "@/features/auth/types/session.types";
import { COOKIE_KEYS,removeCookie,setCookie } from "@/lib/cookies";
import { resolveAppRole,type AppRole } from "@/lib/permissions";

type AuthStoreState = {
  session: Session | null;
  role: AppRole | null;
  setSession: (session: Session | null) => void;
  clear: () => void;
};

export const useAuthStore = create<AuthStoreState>((set) => ({
  session: null,
  role: null,
  setSession: (session) => {
    if (session?.csrfToken) {
      setCookie(COOKIE_KEYS.CSRF_TOKEN, session.csrfToken, { maxAgeSeconds: 60 * 60 * 24 * 7 });
    } else {
      removeCookie(COOKIE_KEYS.CSRF_TOKEN);
    }
    set({
      session,
      role: session ? resolveAppRole(session) : null,
    });
  },
  clear: () => {
    removeCookie(COOKIE_KEYS.CSRF_TOKEN);
    set({ session: null, role: null });
  },
}));
