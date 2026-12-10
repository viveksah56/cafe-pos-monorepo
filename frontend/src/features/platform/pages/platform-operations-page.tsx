import { useQuery } from "@tanstack/react-query";
import { Activity, Database, HardDrive, Shield } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { KpiCard } from "@/components/common/kpi-card";
import { DashboardRefreshBar } from "@/components/dashboard/dashboard-shell";
import { ErrorState, LoadingSkeleton } from "@/components/feedback/state-views";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { platformOperationsService } from "@/features/platform/operations/api/operations.api";
import { errorMessage } from "@/lib/api";

export function PlatformOperationsPage() {
  const health = useQuery({
    queryKey: ["platform", "operations-health"],
    queryFn: ({ signal }) => platformOperationsService.getHealth(signal),
  });

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="System Operations"
          title="System Health & Telemetry"
          subtitle="Verified API, PostgreSQL latency, process memory, and SEC-003 audit retention status."
          icon={<Activity className="size-5" />}
          actions={
            <DashboardRefreshBar
              generatedAt={health.data?.timestamp}
              isFetching={health.isFetching}
              onRefresh={() => void health.refetch()}
            />
          }
        />

        {health.isError && <ErrorState message={errorMessage(health.error, "Could not load system health.")} />}
        {health.isPending ? <LoadingSkeleton rows={2} /> : health.data && (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard label="API & Database" value={`${health.data.apiStatus} / ${health.data.databaseStatus}`} valueClassName="text-status-success-fg capitalize" icon={<Database className="size-4 text-status-success-fg" />} footer={`DB ping: ${health.data.dbLatencyMs} ms`} />
              <KpiCard label="Process Uptime" value={`${health.data.uptimeSeconds}s`} icon={<Activity className="size-4 text-primary" />} footer={`RSS memory: ${health.data.memoryRssMb} MB`} />
              <KpiCard label="Audit Log Volume" value={health.data.auditEventsTotal} icon={<Shield className="size-4 text-primary" />} footer="Append-only SEC-003 ledger" />
              <KpiCard label="Retention Policies" value={health.data.retentionPoliciesConfigured} icon={<HardDrive className="size-4 text-primary" />} footer="OPS-001 backup procedures external" />
            </div>

            <Card>
              <CardHeader><CardTitle className="text-sm">Operational & Backup Boundary</CardTitle></CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Live telemetry reflects real PostgreSQL connectivity and Node.js process metrics. Destructive database restoration and off-site pg_dump verification remain restricted to OPS-001 infrastructure runbooks.
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
