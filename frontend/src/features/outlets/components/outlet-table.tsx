import { ArrowRight,CalendarDays,Store } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card,CardContent,CardFooter,CardHeader,CardTitle } from "@/components/ui/card";
import { Empty,EmptyDescription,EmptyHeader,EmptyMedia,EmptyTitle } from "@/components/ui/empty";
import type { Session } from "@/features/auth/types/session.types";
import { EditOutletButton } from "@/features/outlets/components/outlet-management";
import { money, saleCurrency } from "@/lib/money";
import type { Outlet } from "@/features/outlets/types/outlet.types";

const shortDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

export function OutletTable({ outlets, session }: { outlets: Outlet[]; session: Session }) {
  const can = (permission: string) => session.permissions.includes(permission);
  if (!outlets.length) return <Empty>
    <EmptyHeader><EmptyMedia variant="icon"><Store aria-hidden /></EmptyMedia>
      <EmptyTitle>No matching outlets</EmptyTitle><EmptyDescription>Change your search to see other assigned outlets.</EmptyDescription>
    </EmptyHeader>
  </Empty>;

  return <div className="grid min-w-0 gap-4 p-4 @3xl:grid-cols-2 sm:p-5" aria-label="Available outlets">
    {outlets.map((outlet) => {
      const stats = outlet.stats;
      const sales = stats && can("reports.sales.read")
        ? money(stats.todaySalesPaisa)
        : undefined;
      const metrics = [
        ...(sales ? [{ label: "Issued sales today", value: sales }] : []),
        ...(stats && can("floor.view") ? [{ label: "Tables occupied", value: stats.occupiedTables + "/" + stats.tables }] : []),
        ...(stats && can("order.view") ? [{ label: "Active orders", value: stats.activeOrders }] : []),
        ...(stats && can("stock.view") ? [{ label: "Low-stock items", value: stats.lowStockItems }] : []),
      ];

      return <Card key={outlet.slug} role="article" aria-label={outlet.name}>
        <CardHeader className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Store className="size-4" aria-hidden /></span>
            <div className="min-w-0">
              <CardTitle className="wrap-break-word font-display text-xl font-semibold">
                <h3>{outlet.name}</h3>
              </CardTitle>
              <p className="text-sm text-muted-foreground">{outlet.timeZone} · {outlet.currency === saleCurrency ? saleCurrency : `Currency review required (${outlet.currency})`}</p>
            </div>
          </div>
          {can("outlet.settings.manage") && <EditOutletButton session={session} outlet={outlet} />}
        </CardHeader>
        {metrics.length > 0 && <CardContent>
          <dl className="grid grid-cols-2 gap-3">
            {metrics.map(({ label, value }) => <div key={label} className="min-w-0 rounded-lg bg-muted p-3">
              <dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 wrap-break-word font-semibold tabular-nums">{value}</dd>
            </div>)}
          </dl>
        </CardContent>}
        <CardFooter className="mt-auto flex flex-wrap justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" aria-hidden />
              <time dateTime={outlet.businessDate}>{shortDate.format(new Date(outlet.businessDate))}</time>
            </span>
            {stats && can("drawer.view") && <Badge variant="outline">{stats.openDrawers} open drawers</Badge>}
          </div>
          <Link to={"/outlets/" + outlet.slug} className={buttonVariants({ size: "sm" })}>
            Open workspace <ArrowRight data-icon="inline-end" aria-hidden />
          </Link>
        </CardFooter>
      </Card>;
    })}
  </div>;
}
