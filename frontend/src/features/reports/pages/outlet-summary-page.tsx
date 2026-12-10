import { useEntitlements } from "@/features/subscriptions/hooks/use-entitlements";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Banknote, ChartColumn, Download, ReceiptText, Vault } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import { StatStrip } from "@/components/common/stat-strip";
import { StatusBadge } from "@/components/common/status-badge";
import { SurfacePanel, SurfacePanelBody } from "@/components/common/surface-panel";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { Session } from "@/features/auth/types/session.types";
import { money } from "@/lib/money";
import { errorMessage } from "@/lib/api";
import { reportsService } from "@/features/reports/api/reports.api";
import { RecordsTable } from "@/components/data-table/records-table";

type Summary = {
  outletSlug: string;
  name: string;
  receipts: number;
  billedPaisa: number;
  cashPaisa: number;
  electronicPaisa: number;
  refundedPaisa: number;
  netCollectedPaisa: number;
  depositedPaisa: number;
};

export function OutletSummaryPage({ session }: { session: Session }) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kathmandu" }).format(new Date());
  const [period, setPeriod] = useState({ from: today, to: today });
  const available = useEntitlements(session).data?.features.advanced_reports !== false;
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const queryString = new URLSearchParams(period);
  const report = useQuery({
    enabled: available,
    queryKey: ["outlet-summary", session.businessSlug, session.userSlug, period.from, period.to],
    queryFn: ({ signal }) => reportsService.getOutletSummary<Summary>(queryString.toString(), signal),
  });
  const rows = available ? report.data ?? [] : [];
  const total = {
    billed: rows.reduce((sum, row) => sum + row.billedPaisa, 0),
    collected: rows.reduce((sum, row) => sum + row.netCollectedPaisa, 0),
    deposited: rows.reduce((sum, row) => sum + row.depositedPaisa, 0),
  };

  async function download() {
    setExporting(true);
    setExportError("");
    try {
      const blob = await reportsService.exportOutletSummaryCsv(queryString.toString());
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = "cafe-pos-outlet-summary.csv";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (error) {
      setExportError(errorMessage(error, "Could not export this report."));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
      <PageHeader
        title="Outlet summary"
        subtitle="Compare billed totals, tender mix, and deposits across your outlets."
        icon={<ChartColumn aria-hidden />}
        actions={
          session.permissions.includes("reports.export") ? (
            <Button variant="outline" size="sm" type="button" disabled={exporting} onClick={() => void download()}>
              <Download data-icon="inline-start" />
              <span>Export CSV</span>
            </Button>
          ) : undefined
        }
      />

      <SurfacePanel>
        <SurfacePanelBody>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              setPeriod({ from: String(data.get("from")), to: String(data.get("to")) });
            }}
          >
            <Field className="w-auto">
              <FieldLabel htmlFor="summary-from">From</FieldLabel>
              <Input type="date" id="summary-from" name="from" required defaultValue={today} className="h-9" />
            </Field>
            <Field className="w-auto">
              <FieldLabel htmlFor="summary-to">Through</FieldLabel>
              <Input type="date" id="summary-to" name="to" required defaultValue={today} className="h-9" />
            </Field>
            <Button type="submit" size="sm" className="h-9">Run report</Button>
          </form>
        </SurfacePanelBody>
      </SurfacePanel>

      {!available && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-border/80 bg-card px-4 py-3 text-sm text-muted-foreground">
          <StatusBadge tone="warning">Plan limit</StatusBadge>
          <span>Advanced reporting is unavailable on the current plan. Authorized exports remain available.</span>
        </div>
      )}

      {report.isPending && available && (
        <StatStrip columns={3}>
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </StatStrip>
      )}

      {(report.isError || exportError) && (
        <ErrorState
          title="Could not load summary"
          message={exportError || errorMessage(report.error, "Could not load the summary.")}
          onRetry={() => void report.refetch()}
        />
      )}

      {report.isSuccess && (
        <>
          <StatStrip columns={3}>
            <KpiCard label="Billed" value={money(total.billed)} icon={<ReceiptText />} />
            <KpiCard label="Net collected" value={money(total.collected)} tone="primary" icon={<Banknote />} />
            <KpiCard label="Deposited" value={money(total.deposited)} tone="info" icon={<Vault />} />
          </StatStrip>
          <RecordsTable
            title="Sales and collections by outlet"
            rows={rows}
            rowKey={(row) => row.outletSlug}
            empty="No outlets available to this account."
            columns={[
              { accessorKey: "name", header: "Outlet" },
              { accessorKey: "receipts", header: "Receipts" },
              { accessorKey: "billedPaisa", header: "Billed", cell: ({ row }) => money(row.original.billedPaisa) },
              { accessorKey: "cashPaisa", header: "Cash", cell: ({ row }) => money(row.original.cashPaisa) },
              { accessorKey: "electronicPaisa", header: "Electronic", cell: ({ row }) => money(row.original.electronicPaisa) },
              { accessorKey: "refundedPaisa", header: "Refunded", cell: ({ row }) => money(row.original.refundedPaisa) },
              { accessorKey: "netCollectedPaisa", header: "Net collected", cell: ({ row }) => money(row.original.netCollectedPaisa) },
              { accessorKey: "depositedPaisa", header: "Deposited", cell: ({ row }) => money(row.original.depositedPaisa) },
            ]}
          />
        </>
      )}
    </div>
  );
}
