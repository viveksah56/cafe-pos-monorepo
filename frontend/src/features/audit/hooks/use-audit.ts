import type { AuditFilters } from "@/features/audit/types/audit.types";
import { useInfiniteQuery,useQuery } from "@tanstack/react-query";
import type { Session } from "@/features/auth/types/session.types";
import { auditService } from "@/features/audit/api/audit.api";

export function useAuditLogs(session: Session, filters: AuditFilters) {
  return useInfiniteQuery({
    queryKey: ["audit-logs", session.businessSlug, session.userSlug, filters],
    initialPageParam: null as string | null,
    enabled: session.permissions.includes("audit.read"),
    queryFn: ({ pageParam, signal }) => auditService.listLogs(filters, pageParam, signal),
    getNextPageParam: (lastPage) => lastPage.meta.pagination.nextCursor,
  });
}

export function useAuditSummary(session: Session) {
  return useQuery({
    queryKey: ["audit-summary", session.businessSlug, session.userSlug],
    enabled: session.permissions.includes("audit.read"),
    queryFn: ({ signal }) => auditService.getSummary(signal),
  });
}
