import type { Session } from "@/features/auth/types/session.types";
import { useEffect } from "react";
import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import { clearStaffQueries,staffSessionKey as sessionKey } from "@/lib/query-client";
import { authService } from "@/features/auth/api/auth.api";
import { type RegisterTenantInput,type SignInCredentials } from "@/features/auth/types/credentials.types";

const STAFF_SESSION_EVENT = "cafe-pos:staff-session-change";

function notifyStaffSessionChanged() {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(STAFF_SESSION_EVENT);
  channel.postMessage("changed");
  channel.close();
}

export function StaffSessionSync() {
  const client = useQueryClient();
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(STAFF_SESSION_EVENT);
    channel.onmessage = () => {
      void client.resetQueries({ queryKey: sessionKey });
      clearStaffQueries(client);
    };
    return () => channel.close();
  }, [client]);
  return null;
}

export function useSession() {
  return useQuery({
    queryKey: sessionKey,
    queryFn: ({ signal }) => authService.getSession(signal),
    refetchOnWindowFocus: true,
  });
}

export function useSignIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (credentials: SignInCredentials) => authService.login(credentials),
    onSuccess: async (session) => {
      await client.cancelQueries({ queryKey: sessionKey });
      clearStaffQueries(client);
      client.setQueryData(sessionKey, session);
      notifyStaffSessionChanged();
    },
  });
}

export function useRegisterTenant() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: RegisterTenantInput) => authService.registerTenant(input),
    onSuccess: async (session) => {
      await client.cancelQueries({ queryKey: sessionKey });
      clearStaffQueries(client);
      client.setQueryData(sessionKey, session);
      notifyStaffSessionChanged();
    },
  });
}

export function useSignOut(session: Session) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => authService.logout(session.csrfToken),
    onSuccess: async () => {
      await client.cancelQueries({ queryKey: sessionKey });
      clearStaffQueries(client);
      client.setQueryData(sessionKey, null);
      notifyStaffSessionChanged();
    },
  });
}
