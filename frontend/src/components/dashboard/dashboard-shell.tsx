import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw } from "lucide-react";
import { StatusBadge, type StatusTone } from "@/components/data-display/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function DashboardGrid({
  children,
  columns = 4,
  className,
}: {
  children: React.ReactNode;
  columns?: 2 | 3 | 4;
  className?: string;
}) {
  const colsClass =
    columns === 2
      ? "sm:grid-cols-2"
      : columns === 3
        ? "sm:grid-cols-2 lg:grid-cols-3"
        : "sm:grid-cols-2 lg:grid-cols-4";
  return <div className={cn("grid gap-3", colsClass, className)}>{children}</div>;
}

export function DashboardSection({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function DashboardRefreshBar({
  generatedAt,
  isFetching,
  onRefresh,
}: {
  generatedAt?: string;
  isFetching?: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      {generatedAt && (
        <span className="hidden sm:inline">
          Updated {new Date(generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      )}
      <Button size="sm" variant="outline" onClick={onRefresh} disabled={isFetching}>
        <RefreshCw className={cn("mr-1.5 size-3.5", isFetching && "animate-spin")} />
        Refresh
      </Button>
    </div>
  );
}

export type QuickActionItem = {
  label: string;
  to: string;
  variant?: "default" | "outline" | "secondary";
};

export function QuickActions({
  title = "Quick actions",
  actions,
}: {
  title?: string;
  actions: QuickActionItem[];
}) {
  if (actions.length === 0) return null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {actions.map((item) => (
          <Link
            key={item.to + item.label}
            to={item.to}
            className={buttonVariants({ variant: item.variant ?? "outline", size: "sm" })}
          >
            {item.label}
            <ArrowRight className="ml-1 size-3.5" />
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

export type DashboardAlertItem = {
  severity: StatusTone;
  title: string;
  description: string;
  route?: string;
  actionLabel?: string;
};

export function AlertPanel({
  title = "Operational alerts",
  description,
  alerts,
  emptyText = "No active operational alerts.",
}: {
  title?: string;
  description?: string;
  alerts: DashboardAlertItem[];
  emptyText?: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        {description && <CardDescription className="text-xs">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="grid gap-2">
        {alerts.length === 0 ? (
          <p className="text-xs text-muted-foreground">{emptyText}</p>
        ) : (
          alerts.map((alert, idx) => (
            <div
              key={`${alert.title}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 p-2.5 text-xs"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <StatusBadge tone={alert.severity} label={alert.severity} />
                  <span className="font-medium">{alert.title}</span>
                </div>
                <p className="text-muted-foreground">{alert.description}</p>
              </div>
              {alert.route && (
                <Link to={alert.route} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  {alert.actionLabel ?? "Open"} <ArrowRight className="ml-1 size-3.5" />
                </Link>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
