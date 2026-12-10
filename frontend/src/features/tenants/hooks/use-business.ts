import { useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import type { Session } from "@/features/auth/types/session.types";
import type { BusinessProfile } from "@/features/tenants/types/business.types";
import { businessService } from "@/features/tenants/api/business.api";

export function useBusiness(session: Session) {
  return useQuery({
    queryKey: ["business", session.businessSlug],
    queryFn: ({ signal }) => businessService.getBusiness(signal),
  });
}

export function useUpdateBusiness(session: Session) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Omit<BusinessProfile, "slug">>) =>
      businessService.updateBusiness(input, session.csrfToken),
    onSuccess: (updated) => {
      client.setQueryData(["business", session.businessSlug], updated);
    },
  });
}
