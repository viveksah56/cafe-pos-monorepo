import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  AlertTriangle,
  Armchair,
  Banknote,
  BriefcaseBusiness,
  ChevronRight,
  ClipboardList,
  CookingPot,
  Package,
} from "lucide-react";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { ErrorState } from "@/components/common/error-state";
import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import { StatStrip } from "@/components/common/stat-strip";
import { StatusBadge } from "@/components/common/status-badge";
import { SurfacePanel, SurfacePanelBody, SurfacePanelHeader } from "@/components/common/surface-panel";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { money } from "@/lib/money";
import { useDashboardSummary } from "@/features/dashboards/hooks/use-dashboard";
import { useOutlets } from "@/features/outlets/hooks/use-outlets";
import { errorMessage } from "@/lib/api";
import { canOpenWorkspacePath } from "@/app/router/workspace-access";

export function ManagerDashboardPage() {
  const { session } = useOutletContext<WorkspaceContext>();
  const [outletSlug, setOutletSlug] = useState(session.outletSlugs[0] ?? "");
  const directory = useOutlets(session);
  const outlets = directory.data?.pages.flatMap((page) => page.data) ?? [];
  const summary = useDashboardSummary(session, outletSlug || undefined);
  const activeOutlet = outletSlug || summary.data?.outlets[0]?.slug || "";
  const base = "/outlets/" + activeOutlet;
  const canViewStock = session.permissions.includes("stock.view");
  const actions = [
    { path: "pos", label: "Cash counter", Icon: Banknote },
    { path: "daybook", label: "Daybook and drawer", Icon: Banknote },
    { path: "floor", label: "Dining floor", Icon: Armchair },
    { path: "fulfillment", label: "Scheduled orders", Icon: ClipboardList },
    ...(canViewStock ? [{ path: "inventory", label: "Inventory", Icon: Package }] : []),
  ].filter(({ path }) => canOpenWorkspacePath(session, base + "/" + path));

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
      <PageHeader
        kicker={outlets.find(({ slug }) => slug === activeOutlet)?.name}
        title="Shift overview"
        subtitle="Live branch sales, floor tables, kitchen prep, and stock alerts."
        icon={<BriefcaseBusiness className="size-5" />}
        actions={
          outlets.length > 1 ? (
            <Select
              value={activeOutlet}
              onValueChange={(value) => {
                if (value) setOutletSlug(value);
              }}
            >
              <SelectTrigger size="sm" className="h-8 min-w-[140px] font-mono text-xs" aria-label="Select branch">
                <SelectValue>
                  {outlets.find((outlet) => outlet.slug === activeOutlet)?.name ?? "Choose outlet"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {outlets.map((o) => (
                    <SelectItem key={o.slug} value={o.slug}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          ) : undefined
        }
      />

      {summary.isPending ? (
        <StatStrip columns={4}>
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </StatStrip>
      ) : summary.isError || !summary.data ? (
        <ErrorState
          title="Could not load manager operations"
          message={errorMessage(summary.error, "Could not load manager operations.")}
          onRetry={() => void summary.refetch()}
        />
      ) : (
        <>
          <StatStrip columns={4}>
            <KpiCard
              label="Daily Sales"
              value={money(summary.data.sales.todaySalesPaisa)}
              tone="primary"
              valueClassName="text-success"
              icon={<Banknote />}
              footer={`${summary.data.sales.todayReceipts} completed · ${summary.data.cashier.openDrawers} open drawers`}
            />
            <KpiCard
              label="Active Tables"
              value={`${summary.data.floor.occupiedTables}/${summary.data.floor.totalTables}`}
              tone={summary.data.floor.pendingGuestOrders > 0 ? "warning" : "default"}
              icon={<Armchair />}
              footer={`${summary.data.floor.pendingGuestOrders} pending QR requests`}
            />
            <KpiCard
              label="Kitchen Status"
              value={`${summary.data.kitchen.queued + summary.data.kitchen.preparing} in prep`}
              tone="info"
              icon={<CookingPot />}
              footer={`${summary.data.kitchen.ready} ready for handoff`}
            />
            <KpiCard
              label="Scheduled orders"
              value={summary.data.manager.scheduledOrders}
              icon={<ClipboardList />}
              footer="Active pre-orders"
            />
          </StatStrip>

          {canViewStock && summary.data.manager.lowStockItems.length > 0 && (
            <SurfacePanel>
              <SurfacePanelHeader
                title="Low Stock Alerts"
                icon={<AlertTriangle aria-hidden />}
                badge={
                  <StatusBadge tone="warning" dot>
                    {summary.data.manager.lowStockItems.length} items
                  </StatusBadge>
                }
              />
              <SurfacePanelBody className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {summary.data.manager.lowStockItems.map((item) => (
                  <div
                    key={item.slug}
                    className="flex items-center justify-between rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-medium text-foreground">{item.name}</span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[var(--status-warning-fg)]">
                      {item.quantity} / {item.threshold} {item.unit}
                    </span>
                  </div>
                ))}
              </SurfacePanelBody>
            </SurfacePanel>
          )}

          {activeOutlet && actions.length > 0 && (
            <SurfacePanel>
              <SurfacePanelHeader title="Quick shift actions" description="Jump directly to active floor, counter, or stock tools." />
              <SurfacePanelBody className="grid gap-2.5 @xl:grid-cols-2 @3xl:grid-cols-3">
                {actions.map(({ path, label, Icon }) => (
                  <Link
                    key={path}
                    to={base + "/" + path}
                    className="group flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/35 px-3.5 py-2.5 text-sm font-semibold transition-colors hover:border-primary/45 hover:bg-accent"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{label}</span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                ))}
              </SurfacePanelBody>
            </SurfacePanel>
          )}
        </>
      )}
    </div>
  );
}
