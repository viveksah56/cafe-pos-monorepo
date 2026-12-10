import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/features/system/api/system.api";

export function useServiceReadiness() {
  return useQuery({
    queryKey: ["service-readiness"],
    queryFn: ({ signal }) => systemService.getReadiness(signal),
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
}
