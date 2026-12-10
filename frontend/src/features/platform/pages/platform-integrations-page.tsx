import { useQuery } from "@tanstack/react-query";
import { Plug } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge } from "@/components/data-display/status-badge";
import { RecordsTable } from "@/components/data-table/records-table";
import { ErrorState, LoadingSkeleton } from "@/components/feedback/state-views";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { platformIntegrationsService } from "@/features/platform/integrations/api/integrations.api";
import { errorMessage } from "@/lib/api";

export function PlatformIntegrationsPage() {
  const query = useQuery({
    queryKey: ["platform", "integrations"],
    queryFn: ({ signal }) => platformIntegrationsService.getSummary(signal),
  });

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="Integrations"
          title="Payment & Fiscal Integrations"
          subtitle="Qualification status for Nepalese payment gateways and IRD CBMS fiscal reporting."
          icon={<Plug className="size-5" />}
        />

        {query.isError && <ErrorState message={errorMessage(query.error, "Could not load integration summary.")} />}
        {query.isPending ? <LoadingSkeleton rows={3} /> : query.data && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <KpiCard label="Configured Merchant Gateways" value={query.data.configuredMerchantGateways} />
              <KpiCard label="IRD Fiscal Records" value={query.data.fiscal.totalRecords} footer={query.data.fiscal.authority} />
              <KpiCard
                label="Failed Fiscal Submissions"
                value={query.data.fiscal.failedSubmissions}
                valueClassName={query.data.fiscal.failedSubmissions > 0 ? "text-status-danger-fg" : "text-status-success-fg"}
              />
            </div>

            <RecordsTable
              title="Payment providers"
              rows={query.data.paymentProviders}
              rowKey={(p) => p.provider}
              empty="No providers registered."
              columns={[
                { id: "prov", header: "Provider", cell: ({ row }) => <span className="font-medium uppercase">{row.original.provider}</span> },
                { id: "sbx", header: "Sandbox", cell: ({ row }) => row.original.sandboxQualified ? "Qualified" : "Pending" },
                { id: "prod", header: "Production", cell: ({ row }) => row.original.productionQualified ? "Qualified" : "Requires merchant certification" },
                { id: "st", header: "Status", cell: ({ row }) => <StatusBadge tone={row.original.implemented ? "info" : "warning"} label={row.original.status.replaceAll("_", " ")} /> },
              ]}
            />

            <Card>
              <CardHeader><CardTitle className="text-sm">Credential Isolation Guarantee</CardTitle></CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Merchant payment credentials are encrypted per outlet with AES-256-GCM and are never decrypted or exposed in platform administration views.
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
