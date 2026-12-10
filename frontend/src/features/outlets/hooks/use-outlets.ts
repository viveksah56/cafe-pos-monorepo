import type { CreateOutletInput } from "@/features/outlets/types/outlet.types";
import type { UpdateOutletInput } from "@/features/outlets/types/outlet.types";
import { useInfiniteQuery,useMutation,useQuery,useQueryClient } from "@tanstack/react-query";
import type { Session } from "@/features/auth/types/session.types";
import { outletsService } from "@/features/outlets/api/outlets.api";

export function useOutlets(session: Session, withStats = false) {
  return useInfiniteQuery({
    queryKey: ["outlets", session.businessSlug, session.userSlug, withStats ? "directory" : "picker"],
    enabled: session.permissions.includes("outlet.read"),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => outletsService.listOutlets(pageParam, !withStats, signal),
    getNextPageParam: (lastPage) => lastPage.meta.pagination.nextCursor,
  });
}

export function useOutlet(session: Session, slug: string) {
  return useQuery({
    queryKey: ["outlets", session.businessSlug, session.userSlug, slug],
    enabled: session.permissions.includes("outlet.read") && session.outletSlugs.includes(slug),
    queryFn: ({ signal }) => outletsService.getOutlet(slug, signal),
  });
}

export function useCreateOutlet(session: Session) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOutletInput) =>
      outletsService.createOutlet(input, session.csrfToken),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["staff-session"] });
      await client.invalidateQueries({ queryKey: ["outlets"] });
    },
  });
}

export function useUpdateOutlet(session: Session, outletSlug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateOutletInput) =>
      outletsService.updateOutlet(outletSlug, input, session.csrfToken),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["outlets"] });
    },
  });
}
