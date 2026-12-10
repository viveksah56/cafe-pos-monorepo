import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, Download, LayoutGrid, List, ReceiptText, RotateCcw, Search, Vault, X } from "lucide-react";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge } from "@/components/data-display/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Session } from "@/features/auth/types/session.types";
import { useOutlet } from "@/features/outlets/hooks/use-outlets";
import { counterKey,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { money } from "@/lib/money";
import { type Drawer } from "@/features/cash-register/types/register.types";
import { type Receipt } from "@/features/billing/types/receipt.types";
import { ReceiptDialog } from "@/features/billing/components/receipt-dialog";
import { errorMessage } from "@/lib/api";
import { salesService } from "@/features/reports/api/sales.api";
import { receiptsService } from "@/features/billing/api/receipts.api";
import { RefundDialog } from "@/features/payments/components/refund-dialog";
import { RecordsTable } from "@/components/data-table/records-table";

type ReceiptRow = { slug: string; number: string; totalPaisa: number; issuedAt: string; refunded: boolean; refundedPaisa: number };
type DrawerRow = Drawer & { registerName: string; openedAt: string; closedAt: string | null; movements: { slug: string; amountPaisa: number; reason: string; createdAt: string }[] };
type SalesRow = { day: string; grossPaisa: number; receipts: number; refundPaisa: number; netPaisa: number };

export function HistoryPage({ session, outlet }: { session: Session; outlet: string }) {
  const can = (permission: string) => session.permissions.includes(permission);
  return (
    <div className="grid min-w-0 gap-5">
      {can("invoice.view") && <Receipts session={session} outlet={outlet} />}
      {can("drawer.view") && <Drawers session={session} outlet={outlet} />}
    </div>
  );
}

function Receipts({ session, outlet }: { session: Session; outlet: string }) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [cursor, setCursor] = useState("");
  const [receiptSlug, setReceiptSlug] = useState("");
  const [refunding, setRefunding] = useState<ReceiptRow>();
  const [viewMode, setViewMode] = useState<"list" | "card">("list");
  const canRefund = ["refund.create", "approval.decide", "drawer.view"].every((permission) => session.permissions.includes(permission));
  const query = new URLSearchParams({ q: search, cursor });
  if (!cursor) query.delete("cursor");
  const receipts = useQuery({
    queryKey: [...counterKey(session, outlet), "receipts", query.toString()],
    queryFn: ({ signal }) => receiptsService.listReceipts<ReceiptRow>(outlet, query.toString(), signal),
  });
  const receipt = useCounterQuery<Receipt>(session, outlet, "/counter/receipts/" + receiptSlug, Boolean(receiptSlug));
  const rows = receipts.data?.data ?? [];
  const totalVolumePaisa = rows.reduce((sum, r) => sum + r.totalPaisa, 0);
  const refundedCount = rows.filter((r) => r.refunded || r.refundedPaisa > 0).length;

  return (
    <section className="grid min-w-0 gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <KpiCard label="Receipts in view" value={rows.length} />
        <KpiCard label="Receipt volume" value={money(totalVolumePaisa)} />
        <KpiCard label="Refunded / partial" value={refundedCount} />
      </div>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 font-display text-base">
              <ReceiptText className="size-4 text-primary" aria-hidden="true" />
              Receipts
            </CardTitle>
            <CardDescription>Inspect issued receipts, payment status, and process eligible refunds.</CardDescription>
          </div>
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(input.trim());
              setCursor("");
            }}
          >
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                aria-label="Receipt number"
                placeholder="Receipt number"
                className="pl-9"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={160}
              />
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
            <div className="inline-flex items-center rounded-lg border border-input bg-card p-0.5" role="group" aria-label="Receipts layout">
              <Tooltip>
                <TooltipTrigger render={<Button type="button" size="icon-sm" variant={viewMode === "list" ? "default" : "ghost"} aria-label="List view" aria-pressed={viewMode === "list"} onClick={() => setViewMode("list")}><List className="size-4" aria-hidden="true" /></Button>} />
                <TooltipContent>List view</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger render={<Button type="button" size="icon-sm" variant={viewMode === "card" ? "default" : "ghost"} aria-label="Card view" aria-pressed={viewMode === "card"} onClick={() => setViewMode("card")}><LayoutGrid className="size-4" aria-hidden="true" /></Button>} />
                <TooltipContent>Card view</TooltipContent>
              </Tooltip>
            </div>
          </form>
        </CardHeader>
        <CardContent className="grid gap-3">
          {receipts.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(receipts.error, "Could not load receipts.")}</p>}
          {receipts.isPending && <p role="status" className="text-sm text-muted-foreground">Loading receipts…</p>}
          {receipts.data && viewMode === "list" && (
            <RecordsTable
              title="Receipts"
              rows={rows}
              rowKey={(row) => row.slug}
              empty="No matching receipts."
              columns={[
                {
                  accessorKey: "number",
                  header: "Receipt",
                  cell: ({ row }) => <span className="font-mono text-xs">{row.original.number}</span>,
                },
                {
                  accessorKey: "issuedAt",
                  header: "Issued",
                  cell: ({ row }) => <span className="text-xs text-muted-foreground">{new Date(row.original.issuedAt).toLocaleString()}</span>,
                },
                {
                  accessorKey: "totalPaisa",
                  header: "Total",
                  cell: ({ row }) => <span className="font-mono font-medium">{money(row.original.totalPaisa)}</span>,
                },
                {
                  accessorKey: "refunded",
                  header: "Status",
                  cell: ({ row }) => (
                    <StatusBadge
                      tone={row.original.refunded ? "danger" : row.original.refundedPaisa ? "warning" : "success"}
                      label={row.original.refunded ? "Refunded" : row.original.refundedPaisa ? "Partial refund" : "Paid"}
                    />
                  ),
                },
                {
                  id: "actions",
                  header: "Actions",
                  cell: ({ row }) => (
                    <div className="flex items-center gap-1.5">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="outline"
                              aria-label="View receipt"
                              onClick={() => setReceiptSlug(row.original.slug)}
                            >
                              <ReceiptText className="size-4" aria-hidden="true" />
                            </Button>
                          }
                        />
                        <TooltipContent>View receipt</TooltipContent>
                      </Tooltip>
                      {canRefund && row.original.totalPaisa > 0 && !row.original.refunded && (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                type="button"
                                size="icon-sm"
                                variant="ghost"
                                aria-label="Refund receipt"
                                onClick={() => setRefunding(row.original)}
                              >
                                <RotateCcw className="size-4" aria-hidden="true" />
                              </Button>
                            }
                          />
                          <TooltipContent>Issue refund</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          )}
          {receipts.data && viewMode === "card" && (
            rows.length === 0 ? (
              <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">No matching receipts.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {rows.map((row) => (
                  <article key={row.slug} className="flex flex-col justify-between gap-3 rounded-xl border border-border/70 bg-background/60 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-semibold">{row.number}</p>
                        <time className="text-xs text-muted-foreground">{new Date(row.issuedAt).toLocaleString()}</time>
                      </div>
                      <StatusBadge
                        tone={row.refunded ? "danger" : row.refundedPaisa ? "warning" : "success"}
                        label={row.refunded ? "Refunded" : row.refundedPaisa ? "Partial refund" : "Paid"}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-border/40 pt-3">
                      <span className="font-mono text-base font-bold">{money(row.totalPaisa)}</span>
                      <div className="flex items-center gap-1.5">
                        <Button type="button" size="sm" variant="outline" onClick={() => setReceiptSlug(row.slug)}>
                          <ReceiptText className="size-3.5" aria-hidden="true" /> View
                        </Button>
                        {canRefund && row.totalPaisa > 0 && !row.refunded && (
                          <Tooltip>
                            <TooltipTrigger render={<Button type="button" size="icon-sm" variant="ghost" aria-label="Refund receipt" onClick={() => setRefunding(row)}><RotateCcw className="size-4" aria-hidden="true" /></Button>} />
                            <TooltipContent>Issue refund</TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )
          )}
          {(cursor || receipts.data?.meta.pagination.nextCursor) && (
            <div className="flex gap-2">
              {cursor && <Button type="button" variant="outline" onClick={() => setCursor("")}>First page</Button>}
              {receipts.data?.meta.pagination.nextCursor && (
                <Button type="button" variant="outline" onClick={() => setCursor(receipts.data?.meta.pagination.nextCursor ?? "")}>
                  Next page
                </Button>
              )}
            </div>
          )}
          {receiptSlug && receipt.isError && <p role="alert" className="text-sm text-destructive">Could not open the receipt. Select View receipt to try again.</p>}
          {receiptSlug && receipt.isPending && <p role="status" className="text-sm text-muted-foreground">Opening receipt…</p>}
        </CardContent>
      </Card>
      <ReceiptDialog receipt={receiptSlug ? receipt.data ?? null : null} close={() => setReceiptSlug("")} />
      {refunding && <RefundDialog session={session} outlet={outlet} slug={refunding.slug} close={() => setRefunding(undefined)} />}
    </section>
  );
}

function Drawers({ session, outlet }: { session: Session; outlet: string }) {
  const drawers = useCounterQuery<DrawerRow[]>(session, outlet, "/counter/drawers");
  const [slug, setSlug] = useState("");
  const selected = drawers.data?.find((drawer) => drawer.slug === slug);
  return (
    <section className="grid min-w-0 gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-base">
            <Vault className="size-4 text-primary" aria-hidden="true" />
            Recent drawers
          </CardTitle>
          <CardDescription>Review register sessions, expected cash balances, and variance.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {drawers.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(drawers.error, "Could not load drawers.")}</p>}
          {drawers.isPending && <p role="status" className="text-sm text-muted-foreground">Loading drawers…</p>}
          {drawers.data && (
            <RecordsTable
              title="Drawer history"
              rows={drawers.data}
              rowKey={(row) => row.slug}
              empty="No drawers recorded."
              columns={[
                { accessorKey: "businessDate", header: "Business date" },
                { accessorKey: "registerName", header: "Register" },
                {
                  accessorKey: "status",
                  header: "Status",
                  cell: ({ row }) => (
                    <StatusBadge
                      tone={row.original.status === "open" ? "success" : "neutral"}
                      label={row.original.status}
                    />
                  ),
                },
                {
                  accessorKey: "expectedPaisa",
                  header: "Expected",
                  cell: ({ row }) => <span className="font-mono">{money(row.original.expectedPaisa)}</span>,
                },
                {
                  accessorKey: "countedPaisa",
                  header: "Counted",
                  cell: ({ row }) => <span className="font-mono">{row.original.countedPaisa === null ? "—" : money(row.original.countedPaisa)}</span>,
                },
                {
                  accessorKey: "variancePaisa",
                  header: "Variance",
                  cell: ({ row }) => <span className="font-mono">{row.original.variancePaisa === null ? "—" : money(row.original.variancePaisa)}</span>,
                },
                {
                  id: "movements",
                  header: "Details",
                  cell: ({ row }) => (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            size="icon-sm"
                            type="button"
                            variant={slug === row.original.slug ? "default" : "outline"}
                            aria-label="View drawer movements"
                            onClick={() => setSlug(slug === row.original.slug ? "" : row.original.slug)}
                          >
                            <ArrowLeftRight className="size-4" aria-hidden="true" />
                          </Button>
                        }
                      />
                      <TooltipContent>View movements</TooltipContent>
                    </Tooltip>
                  ),
                },
              ]}
            />
          )}
        </CardContent>
      </Card>
      {selected && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="font-display text-base">
                {selected.registerName} · {selected.businessDate}
              </CardTitle>
              {selected.closeReason && <CardDescription>Closing note: {selected.closeReason}</CardDescription>}
            </div>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button variant="ghost" size="icon-sm" type="button" aria-label="Close details" onClick={() => setSlug("")}>
                    <X className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>Close details</TooltipContent>
            </Tooltip>
          </CardHeader>
          <CardContent className="grid gap-2">
            {selected.movements.map((movement) => (
              <div key={movement.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-medium">{money(movement.amountPaisa)}</span>
                  <span className="text-muted-foreground">·</span>
                  <span>{movement.reason}</span>
                </div>
                <time className="text-xs text-muted-foreground">{new Date(movement.createdAt).toLocaleString()}</time>
              </div>
            ))}
            {!selected.movements.length && (
              <p className="text-sm text-muted-foreground">No adjustments or refunds for this drawer.</p>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}

export function SalesReportPage({ session, outlet }: { session: Session; outlet: string }) {
  const detail = useOutlet(session, outlet);
  const [range, setRange] = useState<{ from: string; to: string }>();
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const businessDate = detail.data?.businessDate ?? "";
  const from = range?.from ?? businessDate;
  const to = range?.to ?? businessDate;
  const path = "/reports/sales?" + new URLSearchParams({ from, to });
  const report = useCounterQuery<SalesRow[]>(session, outlet, path, Boolean(from && to));
  const summary = (report.data ?? []).reduce((totals, row) => ({
    gross: totals.gross + row.grossPaisa, refunds: totals.refunds + row.refundPaisa, net: totals.net + row.netPaisa,
  }), { gross: 0, refunds: 0, net: 0 });

  async function exportCsv() {
    setExporting(true);
    setError("");
    try {
      const blob = await salesService.exportSalesCsv(outlet, path);
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = "cafe-pos-sales.csv";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setError("Could not export the report.");
    } finally {
      setExporting(false);
    }
  }

  return <div className="grid gap-4">
    <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      setRange({ from: String(data.get("from")), to: String(data.get("to")) });
    }} key={businessDate}>
      <Field className="w-auto"><FieldLabel htmlFor="sales-from">From</FieldLabel><Input id="sales-from" type="date" name="from" required defaultValue={businessDate} /></Field>
      <Field className="w-auto"><FieldLabel htmlFor="sales-to">Through</FieldLabel><Input id="sales-to" type="date" name="to" required defaultValue={businessDate} /></Field>
      <Button type="submit">Run report</Button>
      {session.permissions.includes("reports.export") && <Button type="button" variant="outline" onClick={() => void exportCsv()} disabled={!report.data || exporting}>
        <Download data-icon="inline-start" /> {exporting ? "Exporting…" : "Export CSV"}
      </Button>}
    </form>
    {(error || report.isError) && <p role="alert">{error || errorMessage(report.error, "Could not load the sales report.")}</p>}
    {report.isPending && <p role="status">Loading sales…</p>}
    {report.data && <>
      <dl className="grid gap-2 sm:grid-cols-3">
        {[["Cash sales", summary.gross], ["Cash refunded", summary.refunds], ["Net cash sales", summary.net]].map(([label, value]) => <div key={label} className="grid gap-1 rounded-xl border bg-card p-4">
          <dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-xl font-semibold tabular-nums">{money(Number(value))}</dd>
        </div>)}
      </dl>
      <RecordsTable title="Daily cash sales" rows={report.data} rowKey={(row) => row.day} empty="No cash sales or refunds in this date range."
        columns={[
          { accessorKey: "day", header: "Business date" }, { accessorKey: "receipts", header: "Receipts" },
          { accessorKey: "grossPaisa", header: "Cash sales", cell: ({ row }) => money(row.original.grossPaisa) },
          { accessorKey: "refundPaisa", header: "Refunds", cell: ({ row }) => money(row.original.refundPaisa) },
          { accessorKey: "netPaisa", header: "Net sales", cell: ({ row }) => money(row.original.netPaisa) },
        ]} />
    </>}
  </div>;
}
