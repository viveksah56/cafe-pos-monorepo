import { useState } from "react";
import { Link } from "react-router-dom";
import { Banknote,CircleDollarSign,Clock,CreditCard,ReceiptText,Wallet } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { KpiCard } from "@/components/common/kpi-card";
import { StatStrip } from "@/components/common/stat-strip";
import { Badge } from "@/components/ui/badge";
import { Button,buttonVariants } from "@/components/ui/button";
import { Card,CardContent,CardHeader,CardTitle } from "@/components/ui/card";
import { NativeSelect,NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { PAYMENT_METHOD_LABELS,type PaymentMethod } from "@/config/constants";
import type { Session } from "@/features/auth/types/session.types";
import { money } from "@/lib/money";
import { useCounterQuery } from "@/features/pos/hooks/use-counter";
import { type Drawer,type Register } from "@/features/cash-register/types/register.types";
import { DrawerControl } from "@/features/cash-register/components/drawer-control";
import { errorMessage } from "@/lib/api";
import { RecordsTable } from "@/components/data-table/records-table";

type Row = { method: PaymentMethod; payments: number; confirmedPaisa: number; pendingPaisa: number; refundedPaisa: number; netPaisa: number };
type Daybook = { businessDate: string; electronic: boolean; tenders: Row[] };
type Movement = { slug: string; amountPaisa: number; reason: string; createdAt: string };
type DrawerHistory = Drawer & { registerName: string; movements: Movement[] };

export function DaybookPage({ session, outlet }: { session: Session; outlet: string }) {
  const daybook = useCounterQuery<Daybook>(session, outlet, "/counter/daybook");
  const registers = useCounterQuery<Register[]>(session, outlet, "/counter/registers");
  const [selected, setSelected] = useState("");
  const register = registers.data?.find((row) => row.slug === selected) ?? registers.data?.[0];
  const drawers = useCounterQuery<DrawerHistory[]>(session, outlet,
    "/counter/drawers?registerSlug=" + encodeURIComponent(register?.slug ?? ""), Boolean(register));
  const historic = drawers.data?.[0];
  const countedDrawer = register?.drawer ?? historic;
  const rows = daybook.data?.tenders ?? [];
  const cash = rows.find((row) => row.method === "cash");
  const collected = rows.reduce((sum, row) => sum + row.confirmedPaisa, 0);
  const pending = rows.reduce((sum, row) => sum + row.pendingPaisa, 0);

  return <div className="grid min-w-0 gap-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-display text-lg font-semibold">Shift closeout and reconciliation</h2>
        {daybook.data && <p className="text-sm text-muted-foreground">Business date {daybook.data.businessDate}</p>}</div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" type="button" disabled={daybook.isFetching || registers.isFetching || drawers.isFetching}
          onClick={() => { void daybook.refetch(); void registers.refetch(); if (register) void drawers.refetch(); }}>Refresh daybook</Button>
        {session.permissions.includes("invoice.view") && <Link className={buttonVariants({ variant: "outline" })} to={"/outlets/" + outlet + "/history"}>Receipt history</Link>}
      </div>
    </header>
    {(daybook.isError || registers.isError || drawers.isError) && <ErrorState title="Could not load the daybook"
      message={errorMessage(daybook.error ?? registers.error ?? drawers.error, "Could not load the daybook.")}
      onRetry={() => { void daybook.refetch(); void registers.refetch(); if (register) void drawers.refetch(); }} />}
    {daybook.isPending && <Skeleton className="h-24 rounded-xl" />}
    {daybook.isSuccess && <StatStrip columns={daybook.data.electronic ? 4 : 2}>
      <KpiCard label="Confirmed cash" value={money(cash?.confirmedPaisa ?? 0)} tone="primary" icon={<Banknote className="size-4" />} />
      <KpiCard label="Cash refunds" value={money(cash?.refundedPaisa ?? 0)} tone="warning" icon={<ReceiptText className="size-4" />} />
      {daybook.data.electronic && <>
        <KpiCard label="Confirmed electronic" value={money(collected - (cash?.confirmedPaisa ?? 0))} tone="info" icon={<CreditCard className="size-4" />} />
        <KpiCard label="Pending payments" value={money(pending)} tone={pending > 0 ? "warning" : "default"} icon={<Clock className="size-4" />} />
      </>}
    </StatStrip>}
    <div className="grid min-w-0 items-start gap-4 @5xl:grid-cols-[minmax(0,1.45fr)_minmax(16rem,1fr)]">
      <div className="grid min-w-0 gap-4">
        {daybook.isSuccess && <section className="grid min-w-0 gap-2" aria-label="Payment summary">
          <h2 className="font-display font-semibold">Payment summary</h2>
          <RecordsTable title="Payment summary" rows={rows} rowKey={(row) => row.method} empty="No payments recorded for this business date." columns={[
            { accessorKey: "method", header: "Payment method", cell: ({ row }) => PAYMENT_METHOD_LABELS[row.original.method] ?? row.original.method },
            { accessorKey: "payments", header: "Payments" },
            { accessorKey: "confirmedPaisa", header: "Confirmed", cell: ({ row }) => money(row.original.confirmedPaisa) },
            { accessorKey: "pendingPaisa", header: "Pending", cell: ({ row }) => money(row.original.pendingPaisa) },
            { accessorKey: "refundedPaisa", header: "Refunds", cell: ({ row }) => money(row.original.refundedPaisa) },
            { accessorKey: "netPaisa", header: "Net", cell: ({ row }) => money(row.original.netPaisa) },
          ]} />
        </section>}
        <Card size="sm">
          <CardHeader><CardTitle>Cash movement ledger</CardTitle></CardHeader>
          <CardContent className="grid gap-2">
            {historic?.movements.map((row) => <div key={row.slug} className="flex min-w-0 items-start justify-between gap-3 rounded-md bg-muted p-3">
              <div className="min-w-0"><p className="wrap-break-word font-medium">{row.reason}</p><time className="text-xs text-muted-foreground" dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString()}</time></div>
              <span className="shrink-0 font-mono tabular-nums">{money(row.amountPaisa)}</span>
            </div>)}
            {register && drawers.isPending && <Skeleton className="h-12" />}
            {(!register || drawers.isSuccess) && !historic?.movements.length && <p className="text-sm text-muted-foreground">No cash movements on the latest drawer.</p>}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Wallet className="size-4 text-primary" /> Physical cash count</CardTitle></CardHeader>
        <CardContent className="grid gap-3">
          {(registers.data?.length ?? 0) > 1 && <NativeSelect aria-label="Register" value={register?.slug ?? ""} onChange={(event) => setSelected(event.target.value)} className="w-full">
            {registers.data?.map((item) => <NativeSelectOption key={item.slug} value={item.slug}>{item.name}</NativeSelectOption>)}
          </NativeSelect>}
          {countedDrawer && <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-2"><dt>Drawer date</dt><dd className="font-mono">{countedDrawer.businessDate}</dd></div>
            <div className="flex justify-between gap-2"><dt>Opening float</dt><dd className="font-mono">{money(countedDrawer.openingFloatPaisa)}</dd></div>
            <div className="flex justify-between gap-2"><dt>Expected cash</dt><dd className="font-mono">{money(countedDrawer.expectedPaisa)}</dd></div>
            <div className="flex justify-between gap-2"><dt>Counted cash</dt><dd className="font-mono">{countedDrawer.countedPaisa === null ? "Awaiting count" : money(countedDrawer.countedPaisa)}</dd></div>
            <div className="flex justify-between gap-2"><dt>Variance</dt><dd>{countedDrawer.variancePaisa === null ? "—" : <Badge variant={countedDrawer.variancePaisa === 0 ? "outline" : "destructive"}>{money(countedDrawer.variancePaisa)}</Badge>}</dd></div>
          </dl>}
          {register ? <DrawerControl key={register.slug} session={session} outlet={outlet} register={register} /> : !registers.isPending && <p className="text-sm text-muted-foreground"><CircleDollarSign className="mr-1 inline size-4" />No register is configured.</p>}
        </CardContent>
      </Card>
    </div>
  </div>;
}
