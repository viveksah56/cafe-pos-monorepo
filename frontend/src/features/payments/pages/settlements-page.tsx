import { ErrorState } from "@/components/common/error-state";
import { SurfacePanel, SurfacePanelBody, SurfacePanelHeader } from "@/components/common/surface-panel";
import { EmptyState } from "@/components/common/empty-state";
import { NativeSelect,NativeSelectOption } from "@/components/ui/native-select";
import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import type { Session } from "@/features/auth/types/session.types";
import { money,parseCash } from "@/lib/money";
import { useCounterCommand,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { useOutlet } from "@/features/outlets/hooks/use-outlets";
import { OperationDialog,TextField } from "@/components/dialogs/operation-dialog";
import { RecordsTable } from "@/components/data-table/records-table";
import { errorMessage } from "@/lib/api";
import { PAYMENT_METHOD_LABELS,SETTLEMENT_METHODS } from "@/config/constants";
import { tenderLabel,type PaymentMethod } from "@/features/billing/types/billing.types";

type Row = { slug: string; date: string; amountPaisa: number; reference: string | null };
type Settlement = {
  slug: string; settlementDate: string; depositReference: string; method: PaymentMethod;
  grossPaisa: number; refundPaisa: number; feePaisa: number; netPaisa: number;
};

export function SettlementsPage({ session, outlet }: { session: Session; outlet: string }) {
  const [method, setMethod] = useState<Exclude<PaymentMethod, "cash">>("card_terminal");
  const [selected, setSelected] = useState<string[]>([]);
  const [review, setReview] = useState(false);
  const [validation, setValidation] = useState("");
  const pending = useCounterQuery<{ tenders: Row[]; refunds: Row[] }>(session, outlet, "/billing/settlements/unmatched?method=" + method);
  const history = useCounterQuery<Settlement[]>(session, outlet, "/billing/settlements");
  const outletInfo = useOutlet(session, outlet);
  const command = useCounterCommand<{ slug: string }>(session, outlet);
  const tenders = pending.data?.tenders.filter((row) => selected.includes(row.slug)) ?? [];
  const refunds = pending.data?.refunds.filter((row) => selected.includes(row.slug)) ?? [];
  const gross = tenders.reduce((total, row) => total + row.amountPaisa, 0);
  const returns = refunds.reduce((total, row) => total + row.amountPaisa, 0);

  function toggle(slug: string, checked: boolean) {
    setSelected((items) => checked ? [...items, slug] : items.filter((key) => key !== slug));
  }

  function entries(rows: Row[], label: string) {
    return <SurfacePanel>
      <SurfacePanelHeader title={label} badge={<span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">{rows.length}</span>} />
      <SurfacePanelBody className="grid gap-2">
        {pending.isPending && <p role="status" className="text-sm text-muted-foreground">Loading records…</p>}
        {pending.isSuccess && !rows.length && <EmptyState className="min-h-28 py-4" title="No unmatched records" description="All transactions for this method are reconciled." />}
        {rows.map((row) => <label key={row.slug} className="flex cursor-pointer items-center gap-3 rounded-xl border border-border/70 bg-muted/25 p-3 transition-colors hover:border-primary/45 hover:bg-accent/40">
          <Checkbox checked={selected.includes(row.slug)} onCheckedChange={(checked) => toggle(row.slug, checked === true)} />
          <span className="min-w-0 flex-1 break-words text-sm font-medium">{row.reference ?? row.slug}<span className="block text-xs font-normal text-muted-foreground">{row.date}</span></span>
          <span className="font-mono text-sm font-semibold tabular-nums">{money(row.amountPaisa)}</span>
        </label>)}
      </SurfacePanelBody>
    </SurfacePanel>;
  }

  return <div className="grid gap-4">
    <div className="flex flex-wrap items-end justify-between gap-2">
      <label className="grid gap-1 text-sm font-medium">Payment method
        <NativeSelect value={method} onChange={(event) => { setMethod(event.target.value as Exclude<PaymentMethod, "cash">); setSelected([]); }}
          className="w-full max-w-full">
          {SETTLEMENT_METHODS.map((item) => (
            <NativeSelectOption key={item} value={item}>{PAYMENT_METHOD_LABELS[item]}</NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <Button type="button" disabled={!tenders.length} onClick={() => { setValidation(""); command.reset(); setReview(true); }}>Reconcile deposit</Button>
    </div>
    {pending.isError && <ErrorState title="Could not load unmatched transactions" message={errorMessage(pending.error, "Could not load unmatched transactions.")} onRetry={() => void pending.refetch()} />}
    <div className="grid items-start gap-3 md:grid-cols-2">
      {entries(pending.data?.tenders ?? [], "Unmatched payments")}
      {entries(pending.data?.refunds ?? [], "Unmatched refunds")}
    </div>
    <h2 className="font-semibold">Reconciled deposits</h2>
    {history.isError && <p role="alert">Could not load previous deposits.</p>}
    {history.data && <RecordsTable title="Reconciled deposits" rows={history.data} empty="No deposits reconciled." rowKey={(row) => row.slug}
      columns={[
        { accessorKey: "settlementDate", header: "Date" }, { accessorKey: "depositReference", header: "Deposit reference" },
        { accessorKey: "method", header: "Method", cell: ({ row }) => tenderLabel[row.original.method] },
        { accessorKey: "grossPaisa", header: "Gross", cell: ({ row }) => money(row.original.grossPaisa) },
        { accessorKey: "refundPaisa", header: "Refunds", cell: ({ row }) => money(row.original.refundPaisa) },
        { accessorKey: "feePaisa", header: "Fees", cell: ({ row }) => money(row.original.feePaisa) },
        { accessorKey: "netPaisa", header: "Deposit", cell: ({ row }) => money(row.original.netPaisa) },
      ]} />}
    {review && <OperationDialog title="Reconcile deposit" description={`${money(gross)} received and ${money(returns)} refunded in the selected batch.`}
      open pending={command.isPending} disabled={!tenders.length} error={validation || (command.isError ? errorMessage(command.error, "Could not reconcile the deposit.") : undefined)}
      onOpenChange={(open) => { if (!open) setReview(false); }} submit={(form) => {
        const feePaisa = parseCash(String(form.get("fee") || "0"));
        const netPaisa = parseCash(String(form.get("net") ?? ""));
        if (feePaisa === null || netPaisa === null || gross - returns - feePaisa !== netPaisa) {
          setValidation("The deposit must equal gross payments minus refunds and fees.");
          return;
        }
        setValidation("");
        command.mutate({
          endpoint: "/billing/settlements", body: {
            method, depositReference: form.get("reference"), settlementDate: form.get("date"),
            tenderSlugs: tenders.map((row) => row.slug), refundSlugs: refunds.map((row) => row.slug), feePaisa, netPaisa,
          }
        }, { onSuccess: () => { setReview(false); setSelected([]); } });
      }}>
      <TextField name="reference" label="Deposit reference" maxLength={100} />
      <TextField name="date" label="Deposit date" type="date" defaultValue={outletInfo.data?.businessDate} maxLength={10} />
      <TextField name="fee" label="Provider fees (NPR)" defaultValue="0.00" />
      <TextField name="net" label="Actual deposit (NPR)" />
    </OperationDialog>}
  </div>;
}
