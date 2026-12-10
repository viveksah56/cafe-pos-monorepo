import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import type { Session } from "@/features/auth/types/session.types";
import { platformService } from "@/features/platform/api/platform.api";

export function usePlatformOverview(session: Session) {
  return useQuery({
    queryKey: ["platform-overview", session.userSlug],
    enabled: session.permissions.includes("platform.manage"),
    queryFn: ({ signal }) => platformService.getPlatformOverview(signal),
  });
}

export function useUpdateTenantStatus(session: Session) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, status }: { slug: string; status: "active" | "suspended" }) =>
      platformService.updateTenantStatus(slug, status, session.csrfToken),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["platform-overview"] });
    },
  });
}
