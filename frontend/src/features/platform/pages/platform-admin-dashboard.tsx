import { useQuery } from "@tanstack/react-query";
import { Building2, CreditCard, ShieldCheck, Store, TrendingUp, UsersRound } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import {
  AlertPanel,
  DashboardGrid,
  DashboardRefreshBar,
  QuickActions,
  type DashboardAlertItem,
} from "@/components/dashboard/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlatformOverview, useUpdateTenantStatus } from "@/features/platform/hooks/use-platform";
import { platformDashboardService } from "@/features/platform/dashboard/api/dashboard.api";
import { errorMessage } from "@/lib/api";
import { money } from "@/lib/money";

export function PlatformAdminDashboardPage() {
  const { session } = useOutletContext<WorkspaceContext>();
  const overview = usePlatformOverview(session);
  const toggleStatus = useUpdateTenantStatus(session);

  const saasDashboard = useQuery({
    queryKey: ["platform", "dashboard", session.userSlug],
    queryFn: ({ signal }) => platformDashboardService.getDashboard(signal),
  });

  const m = saasDashboard.data?.metrics;
  const alerts: DashboardAlertItem[] = [];
  if (m && m.pendingCustomRequests > 0) {
    alerts.push({
      severity: "info",
      title: `${m.pendingCustomRequests} pending custom plan request(s)`,
      description: "Customer quotation requests awaiting review and private plan assignment.",
      route: "/platform-admin/subscriptions",
      actionLabel: "Review",
    });
  }
  if (m && m.expiringSoon > 0) {
    alerts.push({
      severity: "warning",
      title: `${m.expiringSoon} subscription(s) expiring within 7 days`,
      description: "Active terms or trials approaching renewal deadline.",
      route: "/platform-admin/subscriptions",
      actionLabel: "Monitor",
    });
  }
  if (m && m.deniedSecurityEvents > 0) {
    alerts.push({
      severity: "warning",
      title: `${m.deniedSecurityEvents} denied access event(s)`,
      description: "Review authorization denials in the immutable audit log.",
      route: "/audit",
      actionLabel: "Audit log",
    });
  }

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="Platform Admin · SaaS Control"
          title="SaaS Platform Control"
          subtitle="Subscription revenue (MRR/ARR), multi-tenant workspaces, and security oversight"
          icon={<Building2 className="size-5" />}
          actions={
            <DashboardRefreshBar
              generatedAt={saasDashboard.data?.generatedAt}
              isFetching={saasDashboard.isFetching || overview.isFetching}
              onRefresh={() => {
                void saasDashboard.refetch();
                void overview.refetch();
              }}
            />
          }
        />

        {overview.isPending ? (
          <DashboardGrid>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </DashboardGrid>
        ) : overview.isError || !overview.data ? (
          <Card role="alert">
            <CardContent className="p-6 text-sm text-destructive">
              {errorMessage(overview.error, "Could not load platform overview.")}
            </CardContent>
          </Card>
        ) : (
          <>
            <DashboardGrid>
              <KpiCard
                label="Monthly Recurring Revenue"
                value={m ? money(m.mrrMinor) : "Unavailable"}
                valueClassName="text-status-success-fg"
                icon={<TrendingUp className="size-4 text-status-success-fg" />}
                footer={m ? `ARR ${money(m.arrMinor)} · Collected ${money(m.collectedRevenueMinor)}` : "SaaS billing"}
              />
              <KpiCard
                label="Active & Trial Subscriptions"
                value={m ? `${m.activeSubscriptions} active / ${m.trialingSubscriptions} trial` : "—"}
                icon={<CreditCard className="size-4 text-primary" />}
                footer={m ? `${m.pastDueSubscriptions} past due · ${m.cancelledSubscriptions} cancelled` : "Subscriptions"}
              />
              <KpiCard
                label="Registered Tenants"
                value={`${overview.data.metrics.activeTenants}/${overview.data.metrics.totalTenants}`}
                icon={<Building2 className="size-4 text-primary" />}
                footer={`${overview.data.metrics.suspendedTenants} suspended · ${overview.data.metrics.totalOutlets} outlets`}
              />
              <KpiCard
                label="Security & Audit"
                value={overview.data.metrics.auditEvents}
                icon={<UsersRound className="size-4 text-primary" />}
                footer={
                  <span className={overview.data.metrics.deniedEvents > 0 ? "text-status-warning-fg" : ""}>
                    {overview.data.metrics.deniedEvents} denied attempts · {overview.data.metrics.activeUsers} active users
                  </span>
                }
              />
            </DashboardGrid>

            <div className="grid gap-4 lg:grid-cols-2">
              <AlertPanel
                title="Platform monitoring & alerts"
                description="Live subscription, custom request, and security signals"
                alerts={alerts}
              />
              <div className="grid gap-4">
                <QuickActions
                  actions={[
                    { label: "Manage plans & pricing", to: "/platform-admin/subscriptions", variant: "default" },
                    { label: "View audit logs", to: "/audit" },
                    { label: "Public pricing catalog", to: "/pricing" },
                  ]}
                />
                {saasDashboard.data && saasDashboard.data.charts.planDistribution.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold">Subscriptions by plan</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-2 text-xs">
                      {saasDashboard.data.charts.planDistribution.map((row) => (
                        <div key={row.planSlug} className="flex items-center justify-between border-b border-border/40 pb-1.5 last:border-0 last:pb-0">
                          <span className="font-medium">{row.planName}</span>
                          <span className="font-mono text-muted-foreground">
                            {row.count} sub(s) · {money(row.mrrMinor)}/mo
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>

            <Card aria-labelledby="platform-tenants-heading">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle id="platform-tenants-heading" className="font-display text-lg font-semibold">
                    Businesses
                  </CardTitle>
                  <CardDescription>
                    Live API-backed multi-tenant cafés, branch counts, and status controls.
                  </CardDescription>
                </div>
                <Link to="/audit" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <ShieldCheck data-icon="inline-start" className="size-4" /> Audit Logs
                </Link>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {overview.data.tenants.map((tenant) => (
                  <Card key={tenant.slug} size="sm" className="justify-between bg-secondary/30">
                    <CardHeader className="flex flex-row items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
                          <Store className="size-4" />
                        </span>
                        <div>
                          <CardTitle className="font-display font-bold">{tenant.name}</CardTitle>
                          <CardDescription className="font-mono text-[11px]">
                            {tenant.outlets} outlets · {tenant.users} users
                          </CardDescription>
                        </div>
                      </div>
                      <Badge
                        variant={tenant.status === "active" ? "secondary" : "destructive"}
                        className="font-mono text-[10px] uppercase"
                      >
                        {tenant.status}
                      </Badge>
                    </CardHeader>
                    <CardFooter className="justify-between border-t pt-3">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {new Date(tenant.createdAt).toLocaleDateString()}
                      </span>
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
                    </CardFooter>
                  </Card>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
