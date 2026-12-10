import { NativeSelect,NativeSelectOption } from "@/components/ui/native-select";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
Armchair,Banknote,Building2,ChefHat,ClipboardList,CreditCard,
Flame,ReceiptText,ShieldCheck,Store,UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button,buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Session } from "@/features/auth/types/session.types";
import { money } from "@/lib/money";
import { errorMessage } from "@/lib/api";
import { useDashboardSummary } from "@/features/dashboards/hooks/use-dashboard";
import { usePlatformOverview,useUpdateTenantStatus } from "@/features/platform/hooks/use-platform";
import { type DashboardSummary } from "@/features/dashboards/types/dashboard.types";

export type DashboardKind = "platform" | "owner" | "manager" | "cashier" | "kitchen" | "waiter";

const dashboardMeta: Record<DashboardKind, { label: string; priority: "Essential" | "Recommended" }> = {
  platform: { label: "Platform Admin", priority: "Essential" },
  owner: { label: "Owner", priority: "Essential" },
  manager: { label: "Manager", priority: "Essential" },
  cashier: { label: "Cashier / POS", priority: "Essential" },
  kitchen: { label: "Kitchen (KDS)", priority: "Essential" },
  waiter: { label: "Waiter", priority: "Recommended" },
};

function defaultDashboard(session: Session): DashboardKind {
  if (session.permissions.includes("platform.manage")) return "platform";
  if (session.roleSlug === "role-owner" || session.roleSlug === "role-outlet-admin" || session.roleSlug === "role-finance") return "owner";
  if (session.roleSlug === "role-shift-manager") return "manager";
  if (session.roleSlug === "role-cashier") return "cashier";
  if (session.roleSlug === "role-kitchen" || session.roleSlug === "role-expeditor") return "kitchen";
  if (session.roleSlug === "role-server") return "waiter";
  return "owner";
}

function allowedDashboards(session: Session): DashboardKind[] {
  if (session.permissions.includes("platform.manage")) return ["platform"];
  const list: DashboardKind[] = [];
  if (session.permissions.includes("reports.sales.read") || session.permissions.includes("staff.view")) list.push("owner");
  if (session.permissions.includes("approval.decide") || session.permissions.includes("stock.view")) list.push("manager");
  if (session.permissions.includes("drawer.view") || session.permissions.includes("bill.view")) list.push("cashier");
  if (session.permissions.includes("ticket.view") || session.permissions.includes("station.view")) list.push("kitchen");
  if (session.permissions.includes("floor.view")) list.push("waiter");
  return list.length ? list : ["owner"];
}

export function DashboardsPage({ session, serviceStatus }: { session: Session; serviceStatus: string }) {
  const allowed = allowedDashboards(session);
  const [selected, setSelected] = useState<DashboardKind>(() => defaultDashboard(session));
  const active: DashboardKind = allowed.includes(selected) ? selected : allowed[0]!;
  const [outletSlug, setOutletSlug] = useState<string>("");

  const summary = useDashboardSummary(session, outletSlug || undefined);

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <div className="page-hero">
          <div>
            <p className="page-kicker">{dashboardMeta[active].label} · {dashboardMeta[active].priority}</p>
            <h1 className="display-title">Good to see you, {session.displayName.split(" ")[0]}.</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {summary.data && summary.data.outlets.length > 1 && active !== "platform" && (
              <NativeSelect
                aria-label="Filter dashboard by outlet"
                className="h-10 rounded-lg border bg-card px-3 font-mono text-xs"
                value={outletSlug}
                onChange={(e) => setOutletSlug(e.target.value)}
              >
                <NativeSelectOption value="">All outlets ({summary.data.outlets.length})</NativeSelectOption>
                {summary.data.outlets.map((o) => (
                  <NativeSelectOption key={o.slug} value={o.slug}>{o.name}</NativeSelectOption>
                ))}
              </NativeSelect>
            )}
            <span className="date-tag">{serviceStatus}</span>
          </div>
        </div>

        {allowed.length > 1 && (
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Role dashboards">
            {allowed.map((kind) => (
              <Button
                key={kind}
                type="button"
                role="tab"
                aria-selected={active === kind}
                variant={active === kind ? "default" : "outline"}
                size="sm"
                className="font-display"
                onClick={() => setSelected(kind)}
              >
                {dashboardMeta[kind].label}
              </Button>
            ))}
          </div>
        )}

        {active === "platform" ? (
          <PlatformAdminDashboard session={session} />
        ) : summary.isPending ? (
          <div className="grid gap-3 sm:grid-cols-4"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
        ) : summary.isError || !summary.data ? (
          <div className="surface-panel p-6" role="alert">
            <p className="text-sm text-destructive">{errorMessage(summary.error, "Could not load dashboard metrics.")}</p>
          </div>
        ) : active === "owner" ? (
          <OwnerDashboard data={summary.data} session={session} />
        ) : active === "manager" ? (
          <ManagerDashboard data={summary.data} outletSlug={outletSlug || summary.data.outlets[0]?.slug} />
        ) : active === "cashier" ? (
          <CashierDashboard data={summary.data} outletSlug={outletSlug || summary.data.outlets[0]?.slug} />
        ) : active === "kitchen" ? (
          <KitchenDashboard data={summary.data} outletSlug={outletSlug || summary.data.outlets[0]?.slug} />
        ) : (
          <WaiterDashboard data={summary.data} outletSlug={outletSlug || summary.data.outlets[0]?.slug} />
        )}
      </div>
    </div>
  );
}

function PlatformAdminDashboard({ session }: { session: Session }) {
  const overview = usePlatformOverview(session);
  const toggleStatus = useUpdateTenantStatus(session);

  if (overview.isPending) {
    return <div className="grid gap-3 sm:grid-cols-4"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>;
  }
  if (overview.isError || !overview.data) {
    return <div className="surface-panel p-6" role="alert"><p className="text-sm text-destructive">{errorMessage(overview.error, "Could not load platform overview.")}</p></div>;
  }

  const { metrics, tenants } = overview.data;

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="metric-card">
          <p>SaaS Tenants</p>
          <strong>{metrics.activeTenants}/{metrics.totalTenants}</strong>
          <span>{metrics.suspendedTenants} suspended</span>
        </div>
        <div className="metric-card">
          <p>Total Outlets &amp; Staff</p>
          <strong>{metrics.totalOutlets} outlets</strong>
          <span>{metrics.activeUsers} active users</span>
        </div>
        <div className="metric-card">
          <p>Platform Gross Volume</p>
          <strong className="text-success">{money(metrics.grossVolumePaisa)}</strong>
          <span>{metrics.totalReceipts} receipts · {metrics.activeOrders} active orders</span>
        </div>
        <div className="metric-card">
          <p>Security &amp; Audit</p>
          <strong>{metrics.auditEvents}</strong>
          <span className={metrics.deniedEvents > 0 ? "text-warning" : ""}>{metrics.deniedEvents} denied attempts</span>
        </div>
      </div>

      <section className="surface-panel" aria-labelledby="platform-tenants-heading">
        <div className="directory-header">
          <div>
            <h2 id="platform-tenants-heading" className="font-display text-lg font-semibold">Businesses</h2>
            <p className="mt-1 text-sm text-muted-foreground">Manage multi-tenant cafés, outlet counts, and account status.</p>
          </div>
          <Link to="/audit" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ShieldCheck data-icon="inline-start" className="size-4" /> Audit log
          </Link>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {tenants.map((tenant) => (
            <article key={tenant.slug} className="flex flex-col justify-between gap-3 rounded-xl border bg-secondary/30 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-lg bg-primary/15 text-primary"><Building2 className="size-4" /></span>
                  <div>
                    <h3 className="font-display font-bold">{tenant.name}</h3>
                    <p className="font-mono text-[11px] text-muted-foreground">{tenant.outlets} outlets · {tenant.users} users</p>
                  </div>
                </div>
                <Badge variant={tenant.status === "active" ? "secondary" : "destructive"} className="font-mono text-[10px] uppercase">
                  {tenant.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between border-t pt-3">
                <span className="font-mono text-[11px] text-muted-foreground">{new Date(tenant.createdAt).toLocaleDateString()}</span>
                {tenant.slug !== session.businessSlug && (
                  <Button
                    type="button"
                    size="sm"
                    variant={tenant.status === "active" ? "outline" : "default"}
                    disabled={toggleStatus.isPending}
                    onClick={() => {
                      const next = tenant.status === "active" ? "suspended" : "active";
                      toggleStatus.mutate(
                        { slug: tenant.slug, status: next },
                        { onSuccess: () => toast.success(`${tenant.name} ${next}.`) },
                      );
                    }}
                  >
                    {tenant.status === "active" ? "Suspend" : "Activate"}
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function OwnerDashboard({ data, session }: { data: DashboardSummary; session: Session }) {
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="metric-card">
          <p>Today&apos;s Gross Sales</p>
          <strong className="text-success">{money(data.sales.todaySalesPaisa)}</strong>
          <span>{data.sales.todayReceipts} receipts issued</span>
        </div>
        <div className="metric-card">
          <p>Open Bills Receivable</p>
          <strong className="text-warning">{money(data.cashier.openBillsTotalPaisa)}</strong>
          <span>{data.cashier.openBillsCount} open bills · {data.cashier.openDrawers} open drawers</span>
        </div>
        <div className="metric-card">
          <p>Active Outlets &amp; Staff</p>
          <strong>{data.owner.outletCount} outlets</strong>
          <span>{data.owner.activeStaffCount} active staff accounts</span>
        </div>
        <div className="metric-card">
          <p>Floor &amp; Kitchen</p>
          <strong>{data.floor.occupiedTables}/{data.floor.totalTables} tables</strong>
          <span>{data.kitchen.queued + data.kitchen.preparing} tickets in prep</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/outlets" className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60">
          <Store className="size-5 text-primary" /> Outlets &amp; Branding
        </Link>
        {session.permissions.includes("reports.sales.read") && (
          <Link to="/reports" className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60">
            <ReceiptText className="size-5 text-success" /> Outlet Summary
          </Link>
        )}
        {session.permissions.includes("staff.view") && (
          <Link to="/staff" className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60">
            <UsersRound className="size-5 text-warning" /> Staff &amp; Roles
          </Link>
        )}
        {session.permissions.includes("audit.read") && (
          <Link to="/audit" className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60">
            <ShieldCheck className="size-5 text-primary" /> Audit Log
          </Link>
        )}
      </div>
    </div>
  );
}

function ManagerDashboard({ data, outletSlug }: { data: DashboardSummary; outletSlug?: string }) {
  const base = outletSlug ? `/outlets/${outletSlug}` : "/outlets";
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="metric-card">
          <p>Open Drawers</p>
          <strong>{data.cashier.openDrawers}</strong>
          <span>{money(data.sales.todaySalesPaisa)} today&apos;s sales</span>
        </div>
        <div className="metric-card">
          <p>Floor Occupancy</p>
          <strong>{data.floor.occupiedTables}/{data.floor.totalTables}</strong>
          <span>{data.floor.pendingGuestOrders} pending guest QR orders</span>
        </div>
        <div className="metric-card">
          <p>Scheduled Orders</p>
          <strong>{data.manager.scheduledOrders}</strong>
          <span>Pickup &amp; delivery queue</span>
        </div>
        <div className="metric-card">
          <p>Low Stock Alerts</p>
          <strong className={data.manager.lowStockCount > 0 ? "text-warning" : "text-success"}>{data.manager.lowStockCount}</strong>
          <span>Items at or below threshold</span>
        </div>
      </div>

      {data.manager.lowStockItems.length > 0 && (
        <section className="surface-panel p-4">
          <h2 className="font-display text-base font-semibold">Low stock alerts</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.manager.lowStockItems.map((item) => (
              <div key={item.slug} className="flex items-center justify-between rounded-lg border bg-secondary/30 px-3 py-2 text-sm">
                <span>{item.name}</span>
                <span className="font-mono text-xs text-warning">{item.quantity} / {item.threshold} {item.unit}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {outletSlug && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link to={`${base}/pos`} className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60"><Banknote className="size-5 text-primary" /> Cash Counter</Link>
          <Link to={`${base}/floor`} className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60"><Armchair className="size-5 text-success" /> Dining Floor</Link>
          <Link to={`${base}/fulfillment`} className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60"><ClipboardList className="size-5 text-warning" /> Scheduled Orders</Link>
          <Link to={`${base}/inventory`} className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60"><Store className="size-5 text-primary" /> Inventory</Link>
        </div>
      )}
    </div>
  );
}

function CashierDashboard({ data, outletSlug }: { data: DashboardSummary; outletSlug?: string }) {
  const base = outletSlug ? `/outlets/${outletSlug}` : "/outlets";
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="metric-card">
          <p>Active Drawers</p>
          <strong className={data.cashier.openDrawers > 0 ? "text-success" : "text-warning"}>{data.cashier.openDrawers}</strong>
          <span>{data.cashier.openDrawers > 0 ? "Ready for cash checkout" : "Open a drawer to start"}</span>
        </div>
        <div className="metric-card">
          <p>Open Bills</p>
          <strong>{data.cashier.openBillsCount}</strong>
          <span>{money(data.cashier.openBillsTotalPaisa)} receivable</span>
        </div>
        <div className="metric-card">
          <p>Today&apos;s Receipts</p>
          <strong>{data.sales.todayReceipts}</strong>
          <span>{money(data.sales.todaySalesPaisa)} collected</span>
        </div>
        <div className="metric-card">
          <p>Scheduled Queue</p>
          <strong>{data.manager.scheduledOrders}</strong>
          <span>Pickup &amp; delivery</span>
        </div>
      </div>

      {outletSlug && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link to={`${base}/pos`} className="flex items-center gap-3 rounded-xl border border-primary/40 bg-primary p-4 font-display font-bold text-primary-foreground">
            <Banknote className="size-5" /> Open Cash Counter
          </Link>
          <Link to={`${base}/billing`} className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60">
            <CreditCard className="size-5 text-success" /> Billing &amp; Gateways
          </Link>
          <Link to={`${base}/history`} className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60">
            <ReceiptText className="size-5 text-warning" /> Receipts &amp; Drawers
          </Link>
          <Link to={`${base}/fulfillment`} className="flex items-center gap-3 rounded-xl border bg-card p-4 font-display font-semibold hover:border-primary/60">
            <ClipboardList className="size-5 text-primary" /> Scheduled Orders
          </Link>
        </div>
      )}
    </div>
  );
}

function KitchenDashboard({ data, outletSlug }: { data: DashboardSummary; outletSlug?: string }) {
  const base = outletSlug ? `/outlets/${outletSlug}` : "/outlets";
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="metric-card">
          <p>Queued Tickets</p>
          <strong className="text-warning">{data.kitchen.queued}</strong>
          <span>Waiting to start</span>
        </div>
        <div className="metric-card">
          <p>Preparing Now</p>
          <strong className="text-primary">{data.kitchen.preparing}</strong>
          <span>In progress at stations</span>
        </div>
        <div className="metric-card">
          <p>Ready for Handoff</p>
          <strong className="text-success">{data.kitchen.ready}</strong>
          <span>Awaiting expeditor</span>
        </div>
      </div>

      {outletSlug && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Link to={`${base}/prep`} className="flex items-center gap-3 rounded-xl border border-primary/40 bg-primary p-5 font-display text-lg font-bold text-primary-foreground">
            <Flame className="size-6" /> Open Preparation Board (KDS)
          </Link>
          <Link to={`${base}/expo`} className="flex items-center gap-3 rounded-xl border bg-card p-5 font-display text-lg font-semibold hover:border-primary/60">
            <ChefHat className="size-6 text-success" /> Open Handoff (Expo)
          </Link>
        </div>
      )}
    </div>
  );
}

function WaiterDashboard({ data, outletSlug }: { data: DashboardSummary; outletSlug?: string }) {
  const base = outletSlug ? `/outlets/${outletSlug}` : "/outlets";
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="metric-card">
          <p>Seated Tables</p>
          <strong>{data.floor.occupiedTables}/{data.floor.totalTables}</strong>
          <span>Currently occupied</span>
        </div>
        <div className="metric-card">
          <p>Available Tables</p>
          <strong className="text-success">{data.floor.totalTables - data.floor.occupiedTables}</strong>
          <span>Ready for seating</span>
        </div>
        <div className="metric-card">
          <p>Guest QR Requests</p>
          <strong className={data.floor.pendingGuestOrders > 0 ? "text-warning" : ""}>{data.floor.pendingGuestOrders}</strong>
          <span>Awaiting server confirmation</span>
        </div>
      </div>

      <section className="surface-panel" aria-labelledby="waiter-floor-heading">
        <div className="directory-header">
          <div>
            <h2 id="waiter-floor-heading" className="font-display text-lg font-semibold">Live Dining Floor</h2>
            <p className="mt-1 text-sm text-muted-foreground">Quick view of table seating status.</p>
          </div>
          {outletSlug && (
            <Link to={`${base}/floor`} className={buttonVariants({ size: "sm" })}>Open Dining Floor</Link>
          )}
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
          {data.floor.tables.map((table) => (
            <div key={table.slug} className="rounded-xl border bg-secondary/30 p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold">{table.name}</span>
                <Badge variant={table.partySize > 0 ? "secondary" : "outline"} className="font-mono text-[10px] uppercase">
                  {table.partySize > 0 ? `${table.partySize}/${table.seats} seated` : `${table.seats} seats`}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
