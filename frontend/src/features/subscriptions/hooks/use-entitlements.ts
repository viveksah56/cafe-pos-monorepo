import { useQuery } from "@tanstack/react-query";
import type { Session } from "@/features/auth/types/session.types";
import { entitlementQueryRoot, fetchEntitlements } from "../api/entitlements.api";

export function useEntitlements(session: Session) {
  return useQuery({
    queryKey: [...entitlementQueryRoot, session.businessSlug, session.userSlug],
    queryFn: ({ signal }) => fetchEntitlements(session.businessSlug, signal),
    enabled: session.permissions.includes("outlet.read"),
    refetchOnWindowFocus: true,
  });
}
