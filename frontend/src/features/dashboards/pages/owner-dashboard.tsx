import { lazy,Suspense,useMemo,useState } from "react";
import { Link,useOutletContext } from "react-router-dom";
import {
AlertTriangle,
Banknote,
Coffee,
CreditCard,
Download,
RefreshCw,
ShieldCheck,
Store,
TrendingUp,
} from "lucide-react";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { ErrorState } from "@/components/common/error-state";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge } from "@/components/common/status-badge";
import { SurfacePanel, SurfacePanelBody, SurfacePanelHeader } from "@/components/common/surface-panel";
import { Badge } from "@/components/ui/badge";
import { Button,buttonVariants } from "@/components/ui/button";
import {
Card,
CardContent,
} from "@/components/ui/card";
import {
Select,
SelectContent,
SelectGroup,
SelectItem,
SelectTrigger,
SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs,TabsList,TabsTrigger } from "@/components/ui/tabs";
import { money } from "@/lib/money";
import { useDashboardSummary } from "@/features/dashboards/hooks/use-dashboard";
import { type DashboardRange } from "@/features/dashboards/types/dashboard.types";
import { useOutlets } from "@/features/outlets/hooks/use-outlets";
import { errorMessage } from "@/lib/api";

const CHANNEL_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const ChannelChart = lazy(async () => ({ default: (await import("@/features/dashboards/components/owner-charts")).ChannelChart }));
const HourlyChart = lazy(async () => ({ default: (await import("@/features/dashboards/components/owner-charts")).HourlyChart }));

function formatChannelName(channel: string): string {
  switch (channel) {
    case "dine_in":
      return "Dine-In";
    case "counter":
      return "Counter";
    case "takeaway":
      return "Takeaway";
    case "delivery":
      return "Delivery";
    case "guest_qr":
      return "Guest Table QR";
    default:
      return channel;
  }
}

function formatTenderName(method: string): string {
  switch (method) {
    case "cash":
      return "Cash";
    case "qr":
    case "fonepay":
      return "QR / Fonepay";
    case "card_terminal":
    case "card":
      return "Card";
    default:
      return method.toUpperCase();
  }
}

export function OwnerDashboardPage() {
  const { session } = useOutletContext<WorkspaceContext>();
  const [outletSlug, setOutletSlug] = useState("");
  const [range, setRange] = useState<DashboardRange>("today");
  const summary = useDashboardSummary(session, outletSlug || undefined, range);

  const outletDirectory = useOutlets(session);
  const canExport = session.permissions.includes("reports.export");
  const data = summary.data;
  const exec = data?.executive;
  const outlets = outletDirectory.data?.pages.flatMap((page) => page.data) ?? [];
  const outletMatrix = exec?.outletMatrix ?? [];
  const channelMix = exec?.channelMix ?? [];
  const hourly = exec?.hourlyDistribution ?? [];
  const topItems = exec?.topItems ?? [];
  const tenders = exec?.tenders ?? [];

  const peakHour = useMemo(
    () =>
      hourly.reduce(
        (best, cur) => (cur.orders > best.orders ? cur : best),
        { hour: 12, label: "12h", orders: 0, salesPaisa: 0 },
      ),
    [hourly],
  );
  const morningOrders = useMemo(
    () =>
      hourly
        .filter((h) => h.hour >= 7 && h.hour <= 11)
        .reduce((sum, h) => sum + h.orders, 0),
    [hourly],
  );
  const lunchOrders = useMemo(
    () =>
      hourly
        .filter((h) => h.hour >= 12 && h.hour <= 15)
        .reduce((sum, h) => sum + h.orders, 0),
    [hourly],
  );
  const eveningOrders = useMemo(
    () =>
      hourly
        .filter((h) => h.hour >= 16 && h.hour <= 20)
        .reduce((sum, h) => sum + h.orders, 0),
    [hourly],
  );

  const lowStockItems = data?.manager.lowStockItems ?? [];
  const queuedTickets = (data?.kitchen.queued ?? 0) + (data?.kitchen.preparing ?? 0);
  const alertCount =
    lowStockItems.length +
    (queuedTickets > 0 ? 1 : 0) +
    ((data?.floor.pendingGuestOrders ?? 0) > 0 ? 1 : 0);

  function exportCsv() {
    if (!canExport || !data || !exec) return;
    const rows = [
      ["Outlet", "Day Sales (NPR)", "Orders", "Occupied Tables", "Total Tables", "Open KDS Tickets"],
      ...outletMatrix.map((o) => [
        o.name,
        (o.daySalesPaisa / 100).toFixed(2),
        String(o.dayReceipts),
        String(o.occupiedTables),
        String(o.totalTables),
        String(o.openTickets),
      ]),
    ];
    const csv = rows.map((r) => r.map((value) => {
      const safe = /^[=+@\-\s]/.test(value) ? "'" + value : value;
      return '"' + safe.replaceAll('"', '""') + '"';
    }).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cafe-pos-admin-${range}-${outletSlug || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader title="Outlet overview" subtitle="Review sales, collections and outlet activity." icon={<TrendingUp aria-hidden />} />
        <Card size="sm" className="bg-card/85">
          <CardContent className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Tabs
                value={range}
                onValueChange={(value) => {
                  if (value === "today" || value === "yesterday" || value === "7d") {
                    setRange(value);
                  }
                }}
              >
                <TabsList aria-label="Date range filter">
                  <TabsTrigger value="today">Today</TabsTrigger>
                  <TabsTrigger value="yesterday">Yesterday</TabsTrigger>
                  <TabsTrigger value="7d">Last 7 days</TabsTrigger>
                </TabsList>
              </Tabs>

              {outlets.length > 0 && (
                <Select
                  value={outletSlug || "__all__"}
                  onValueChange={(value) => setOutletSlug(value === "__all__" || !value ? "" : value)}
                >
                  <SelectTrigger size="sm" className="h-8 min-w-[200px] font-mono text-xs" aria-label="Filter dashboard by outlet">
                    <SelectValue>{outlets.find((outlet) => outlet.slug === outletSlug)?.name ?? "All outlets"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent><SelectGroup>
                    <SelectItem value="__all__">
                      All outlets
                    </SelectItem>
                    {outlets.map((o) => (
                      <SelectItem key={o.slug} value={o.slug}>
                        {o.name}
                      </SelectItem>
                    ))}
                  </SelectGroup></SelectContent>
                </Select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canExport && <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!data}
                onClick={exportCsv}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Export CSV
              </Button>}
              <Button
                type="button"
                size="sm"
                disabled={summary.isFetching}
                onClick={() => void summary.refetch()}
              >
                <RefreshCw
                  className={`mr-1.5 h-3.5 w-3.5 ${summary.isFetching ? "animate-spin" : ""}`}
                />
                Refresh report
              </Button>
            </div>
          </CardContent>
        </Card>

        {summary.isPending ? (
          <div className="grid min-w-0 gap-3.5 @lg:grid-cols-2 @5xl:grid-cols-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : summary.isError || !data || !exec ? (
          <ErrorState
            title="Could not load executive dashboard"
            message={errorMessage(summary.error, "Could not load executive dashboard.")}
            onRetry={() => void summary.refetch()}
          />
        ) : (
          <>
            {/* 4 Primary KPI Cards */}
            <div className="grid min-w-0 gap-3 @lg:grid-cols-2 @5xl:grid-cols-4">
              <KpiCard
                label="Issued sales"
                value={money(exec.netSalesPaisa)}
                icon={<Banknote className="size-4 text-primary" />}
                footer={
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>Gross: {money(exec.grossSalesPaisa)}</span>
                    <span className="text-warning">Discounts: -{money(exec.discountsPaisa)}</span>
                  </div>
                }
              />

              {session.permissions.includes("fiscal.view") && <KpiCard
                label="VAT on fiscal records"
                value={money(exec.vatPaisa)}
                icon={<ShieldCheck className="size-4 text-success" />}
                footer={
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>{exec.fiscalDocsCount} fiscal records</span>
                  </div>
                }
              />}

              <KpiCard
                label="Receipts issued"
                value={data.sales.todayReceipts}
                icon={<Coffee className="size-4 text-warning" />}
                footer={
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>Avg: {money(exec.avgTicketPaisa)}</span>
                    <span>
                      Counter {money(exec.counterAvgPaisa)} · Dine-in {money(exec.dineInAvgPaisa)}
                    </span>
                  </div>
                }
              />

              <KpiCard
                label="Electronic share of collections"
                value={`${exec.digitalSharePct}%`}
                valueClassName="text-warning"
                icon={<CreditCard className="size-4 text-primary" />}
                footer={
                  <div className="flex flex-wrap gap-3 text-[11px]">
                    {tenders.length === 0 ? (
                      <span>No confirmed tenders in this period</span>
                    ) : (
                      tenders.map((t) => (
                        <span key={t.method}>
                          {formatTenderName(t.method)}: {t.sharePct}%
                        </span>
                      ))
                    )}
                  </div>
                }
              >
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-secondary">
                  {tenders.map((t, idx) => (
                    <div
                      key={t.method}
                      style={{
                        width: `${t.sharePct}%`,
                        backgroundColor: CHANNEL_COLORS[idx % CHANNEL_COLORS.length],
                      }}
                    />
                  ))}
                </div>
              </KpiCard>
            </div>

            {/* Outlet activity */}
            <SurfacePanel aria-labelledby="outlet-matrix-heading">
              <SurfacePanelHeader
                title={<span id="outlet-matrix-heading">Outlet activity</span>}
                description="Sales, tables, and drawers for the selected outlets."
                actions={
                  <StatusBadge tone="success" dot>
                    {data.cashier.openDrawers} Open Drawers
                  </StatusBadge>
                }
              />
              <SurfacePanelBody>
                <div className="grid gap-3 @2xl:grid-cols-2 @3xl:grid-cols-3">
                  {outletMatrix.map((outlet) => (
                    <Link
                      key={outlet.slug}
                      to={`/outlets/${outlet.slug}`}
                      className="grid gap-3 rounded-xl border border-border/80 bg-muted/30 p-4 transition-colors hover:border-primary/50 hover:bg-accent/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="size-2 rounded-full bg-[var(--status-success-fg)]" aria-hidden="true" />
                          <span className="font-display text-sm font-semibold text-foreground">{outlet.name}</span>
                        </div>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {outlet.registerCount} {outlet.registerCount === 1 ? "Register" : "Registers"}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[11px] text-muted-foreground">Period Sales</p>
                          <p className="font-display text-lg font-bold tabular-nums">
                            {money(outlet.daySalesPaisa)}
                          </p>
                          <p className="text-xs text-[var(--status-success-fg)]">
                            {outlet.dayReceipts} Orders
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Table Occupancy</p>
                          <p className="font-display text-lg font-bold tabular-nums text-[var(--status-warning-fg)]">
                            {outlet.occupancyPct}%
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {outlet.occupiedTables} / {outlet.totalTables} Tables
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                        <span>Open Kitchen Queue: {outlet.openTickets}</span>
                        <span
                          className={
                            outlet.drawerVariancePaisa === 0
                              ? "text-[var(--status-success-fg)]"
                              : "text-[var(--status-warning-fg)]"
                          }
                        >
                          Variance: {money(outlet.drawerVariancePaisa)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </SurfacePanelBody>
            </SurfacePanel>

            {/* Middle Analytics Row: Sales by service & Peak Hourly Distribution */}
            <div className="grid gap-4 @3xl:grid-cols-2">
              <section className="surface-panel grid gap-4 p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-semibold">Sales by service</h2>
                    <p className="text-xs text-muted-foreground">
                      Dine-in, counter, pickup, and delivery
                    </p>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {money(exec.netSalesPaisa)} Total
                  </span>
                </div>

                {channelMix.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    No completed orders in this period.
                  </p>
                ) : (
                  <div className="grid items-center gap-4 @2xl:grid-cols-[minmax(120px,164px)_minmax(0,1fr)]">
                    <div className="h-44 w-full">
                      <Suspense fallback={<Skeleton className="h-full w-full" />}><ChannelChart rows={channelMix} /></Suspense>
                    </div>
                    <div className="grid gap-2.5">
                      {channelMix.map((ch, idx) => (
                        <div
                          key={ch.channel}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="size-2.5 rounded-sm"
                              style={{
                                backgroundColor: CHANNEL_COLORS[idx % CHANNEL_COLORS.length],
                              }}
                            />
                            <span>{formatChannelName(ch.channel)}</span>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <span className="font-semibold">{money(ch.salesPaisa)}</span>{" "}
                            <span className="text-muted-foreground">({ch.sharePct}%)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              <section className="surface-panel grid gap-4 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-semibold">
                      Receipts by hour
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Times are local to each outlet.
                    </p>
                  </div>
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {peakHour.orders ? "Peak " + peakHour.label + " · " + peakHour.orders : "No peak"}
                  </Badge>
                </div>

                <div className="h-44 w-full">
                  {peakHour.orders > 0
                    ? <Suspense fallback={<Skeleton className="h-full w-full" />}><HourlyChart rows={hourly} /></Suspense>
                    : <p className="grid h-full place-items-center text-sm text-muted-foreground">No receipts in this period.</p>}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-lg border border-border bg-background/60 p-2">
                    <p className="text-muted-foreground">Morning (07–11h)</p>
                    <p className="font-mono font-semibold">{morningOrders} Orders</p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/60 p-2">
                    <p className="text-muted-foreground">Lunch (12–15h)</p>
                    <p className="font-mono font-semibold">{lunchOrders} Orders</p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/60 p-2">
                    <p className="text-muted-foreground">Evening (16–20h)</p>
                    <p className="font-mono font-semibold">{eveningOrders} Orders</p>
                  </div>
                </div>
              </section>
            </div>

            {/* Bottom Operational Row: Alerts & Top Performing Dishes */}
            <div className="grid gap-4 @3xl:grid-cols-2">
              <SurfacePanel>
                <SurfacePanelHeader
                  title="Operational alerts"
                  icon={<AlertTriangle className="text-warning" aria-hidden />}
                  actions={
                    <StatusBadge tone={alertCount > 0 ? "danger" : "neutral"} dot={alertCount > 0}>
                      {alertCount} {alertCount === 1 ? "Action Item" : "Action Items"}
                    </StatusBadge>
                  }
                />
                <SurfacePanelBody className="grid gap-2.5">
                  {lowStockItems.map((item) => (
                    <div
                      key={item.slug}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-foreground">{item.name}</p>
                        <p className="text-muted-foreground">
                          Reorder threshold: {item.threshold} {item.unit}
                        </p>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-[var(--status-danger-fg)]">
                        {item.quantity} {item.unit} left
                      </span>
                    </div>
                  ))}
                  {queuedTickets > 0 && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3 text-xs">
                      <div>
                        <p className="font-semibold text-foreground">Active Kitchen Queue</p>
                        <p className="text-muted-foreground">
                          {data.kitchen.queued} queued · {data.kitchen.preparing} preparing
                        </p>
                      </div>
                      <Link
                        to="/kitchen/display"
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        Open KDS
                      </Link>
                    </div>
                  )}
                  {data.floor.pendingGuestOrders > 0 && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/35 p-3 text-xs">
                      <div>
                        <p className="font-semibold text-foreground">Pending Guest QR Orders</p>
                        <p className="text-muted-foreground">
                          {data.floor.pendingGuestOrders} waiting staff acceptance
                        </p>
                      </div>
                      <Link
                        to="/waiter/dashboard"
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        Review Floor
                      </Link>
                    </div>
                  )}
                  {alertCount === 0 && (
                    <EmptyState
                      className="min-h-32 py-6"
                      title="All clear"
                      description="No critical stock or queue alerts right now."
                    />
                  )}
                </SurfacePanelBody>
              </SurfacePanel>

              <SurfacePanel>
                <SurfacePanelHeader
                  title="Top-selling items"
                  icon={<TrendingUp className="text-success" aria-hidden />}
                  actions={
                    <Link
                      to="/reports"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                    >
                      <Store className="size-3.5" aria-hidden="true" /> Full Reports
                    </Link>
                  }
                />
                <SurfacePanelBody>
                  {topItems.length === 0 ? (
                    <EmptyState
                      className="min-h-32 py-6"
                      title="No sales recorded"
                      description="No dish sales recorded in this period."
                    />
                  ) : (
                    <div className="grid gap-2">
                      {topItems.map((item, idx) => (
                        <div
                          key={item.name}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <span className="grid size-6 place-items-center rounded-md bg-secondary font-mono text-[11px] font-bold">
                              {idx + 1}
                            </span>
                            <span className="font-medium text-foreground">{item.name}</span>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <p className="font-semibold text-foreground">{item.quantity} Sold</p>
                            <p className="text-muted-foreground">{money(item.revenuePaisa)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SurfacePanelBody>
              </SurfacePanel>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
