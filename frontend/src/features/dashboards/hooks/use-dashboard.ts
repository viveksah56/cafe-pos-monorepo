import type { DashboardRange } from "@/features/dashboards/types/dashboard.types";
import { useQuery } from "@tanstack/react-query";
import type { Session } from "@/features/auth/types/session.types";
import { dashboardsService } from "@/features/dashboards/api/dashboard.api";

export function useDashboardSummary(
  session: Session,
  outletSlug?: string,
  range: DashboardRange = "today",
  enabled = true,
) {
  return useQuery({
    queryKey: ["dashboard-summary", session.businessSlug, session.userSlug, outletSlug ?? "all", range],
    enabled: enabled && session.permissions.includes("outlet.read"),
    queryFn: ({ signal }) => dashboardsService.getSummary(outletSlug, range, signal),
  });
}
