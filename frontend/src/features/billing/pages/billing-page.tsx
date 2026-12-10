import { Field,FieldLabel } from "@/components/ui/field";
import { useDeferredValue,useRef,useState } from "react";
import { Link,useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle,ArrowLeft,Banknote,Clock,CreditCard,LayoutGrid,List,QrCode,ReceiptText,Search } from "lucide-react";
import { Tooltip,TooltipContent,TooltipTrigger } from "@/components/ui/tooltip";
import { Button,buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { Session } from "@/features/auth/types/session.types";
import { counterKey,useCounterCommand,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { money,parseCash } from "@/lib/money";
import { type Receipt } from "@/features/billing/types/receipt.types";
import { type Register } from "@/features/cash-register/types/register.types";
import { ReceiptDialog } from "@/features/billing/components/receipt-dialog";
import { ChoiceField,OperationDialog,TextField } from "@/components/dialogs/operation-dialog";
import { errorMessage } from "@/lib/api";
import { billingService } from "@/features/billing/api/billing.api";
import { BillPlan } from "@/features/billing/components/bill-plan";
import { StatusBadge } from "@/components/data-display/status-badge";
import { KpiCard } from "@/components/common/kpi-card";
import { Skeleton } from "@/components/ui/skeleton";
import { GatewayCheckoutDialog } from "@/features/payments/components/checkout/gateway-checkout-dialog";
import { gatewayProviders,isGatewayMethod,tenderLabel,type Bill,type BillOrder,type BillResult,type BillSummary,type PaymentMethod } from "@/features/billing/types/billing.types";
import { type GatewayAvailability } from "@/features/payments/types/checkout.types";

import { canOpenPaymentCheckout, paymentReviewGuidance, paymentStatusLabels, type PaymentStatus } from "@/features/payments/types/payment-recovery.types";

type Context = { session: Session; outlet: string };

export function BillingPage({ session, outlet }: Context) {
  const [params, setParams] = useSearchParams();
  const orderSlug = params.get("orderSlug") ?? "";
  const tableSlug = params.get("tableSlug") ?? "";
  const tableVersion = Number(params.get("tableVersion") ?? "");
  const [cursor, setCursor] = useState("");
  const [selected, setSelected] = useState("");
  const [planning, setPlanning] = useState(false);
  const [receiptSlug, setReceiptSlug] = useState("");
  const [includeIssued, setIncludeIssued] = useState(true);
  const [billView, setBillView] = useState<"list" | "card">("list");
  const detailRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const order = useCounterQuery<BillOrder>(session, outlet, "/billing/orders/" + orderSlug, Boolean(orderSlug));
  const methods = useCounterQuery<GatewayAvailability>(session, outlet, "/billing/methods", session.permissions.includes("payment.create"));
  const query = new URLSearchParams({ limit: "30", compact: "true" });
  if (orderSlug) query.set("orderSlug", orderSlug);
  else {
    if (includeIssued) query.set("includeIssued", "true");
    if (cursor) query.set("cursor", cursor);
  }
  const bills = useQuery({
    queryKey: [...counterKey(session, outlet), "bills", query.toString()],
    queryFn: ({ signal }) => billingService.listBills<BillSummary>(outlet, query.toString(), signal),
  });
  const receipt = useCounterQuery<Receipt>(session, outlet, "/counter/receipts/" + receiptSlug, Boolean(receiptSlug));
  const build = useCounterCommand<BillResult>(session, outlet);
  const releaseTable = useCounterCommand(session, outlet);

  function handleReceiptIssued(slug: string) {
    setReceiptSlug(slug);
    if (tableSlug && Number.isFinite(tableVersion) && tableVersion > 0 && session.permissions.includes("floor.close")) {
      releaseTable.mutate(
        { endpoint: "/floor/tables/" + tableSlug + "/release", body: { expectedVersion: tableVersion } },
        { onError: () => {} }
      );
    }
  }
  const allBills = bills.data?.data ?? [];
  const needle = useDeferredValue(search).trim().toLowerCase();
  const filteredBills = needle
    ? allBills.filter((bill) => `${bill.orderNumber} ${bill.slug} ${bill.receipt?.number ?? ""}`.toLowerCase().includes(needle))
    : allBills;
  const active = filteredBills.find((bill) => bill.slug === selected) ?? filteredBills[0];
  const detail = useCounterQuery<Bill>(session, outlet, "/billing/bills/" + (active?.slug ?? ""), Boolean(active));
  const snapshot = order.data;
  const canCreate = session.permissions.includes("bill.create");
  const showPlan = snapshot && !snapshot.billSlugs.length && !snapshot.legacyReceiptSlug &&
    ["accepted", "handed_over"].includes(snapshot.status);

  const totalDue = allBills.reduce((sum, b) => sum + b.remainingPaisa, 0);
  const totalCollected = allBills.reduce((sum, b) => sum + b.collectedPaisa, 0);
  const totalPending = allBills.reduce((sum, b) => sum + b.pendingPaisa, 0);

  return <div className="grid gap-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        {tableSlug && (
          <Link to={`/outlets/${outlet}/floor`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Floor
          </Link>
        )}
        <ReceiptText className="size-5 text-primary" aria-hidden="true" />
        <h2 className="font-display text-lg font-semibold">{snapshot ? "Order " + snapshot.number : "Billing dashboard"}</h2>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {session.permissions.includes("invoice.view") && (
          <Link to={"/outlets/" + outlet + "/history"} className={buttonVariants({ variant: "outline", size: "sm" })}>Receipts & drawers</Link>
        )}
        {session.permissions.includes("finance.settle") && (
          <Link to={"/outlets/" + outlet + "/settlements"} className={buttonVariants({ variant: "outline", size: "sm" })}>Settlements</Link>
        )}
        {session.permissions.includes("fiscal.view") && (
          <Link to={"/outlets/" + outlet + "/fiscal"} className={buttonVariants({ variant: "outline", size: "sm" })}>Fiscal</Link>
        )}
        {orderSlug && <Button type="button" variant="outline" size="sm" onClick={() => { setParams({}); setSelected(""); setCursor(""); }}>All bills</Button>}
        {showPlan && canCreate && <Button type="button" onClick={() => { build.reset(); setPlanning(true); }}>Create bills</Button>}
      </div>
    </div>

    {!orderSlug && bills.isSuccess && (
      <div className="grid gap-3 sm:grid-cols-2 @4xl:grid-cols-4">
        <KpiCard label="Loaded bills" value={allBills.length} />
        <KpiCard label="Amount due" value={money(totalDue)} />
        <KpiCard label="Confirmed collected" value={money(totalCollected)} />
        <KpiCard label="Pending verification" value={money(totalPending)} />
      </div>
    )}

    {!orderSlug && (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-0 w-full max-w-sm sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            className="pl-9"
            placeholder="Search order # or receipt #"
            aria-label="Search bills"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-lg border border-input bg-card p-0.5" role="group" aria-label="Bills layout">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant={billView === "list" ? "default" : "ghost"}
                    aria-label="List view"
                    aria-pressed={billView === "list"}
                    onClick={() => setBillView("list")}
                  >
                    <List className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>List view</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant={billView === "card" ? "default" : "ghost"}
                    aria-label="Card view"
                    aria-pressed={billView === "card"}
                    onClick={() => setBillView("card")}
                  >
                    <LayoutGrid className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>Card view</TooltipContent>
            </Tooltip>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={includeIssued}
              onCheckedChange={(checked) => { setIncludeIssued(checked === true); setCursor(""); setSelected(""); }}
            />
            <span>Include issued bills</span>
          </label>
        </div>
      </div>
    )}

    {orderSlug && order.isPending && <p role="status">Loading order…</p>}
    {order.isError && <p role="alert">{errorMessage(order.error, "Could not load the order.")}</p>}
    {snapshot?.legacyReceiptSlug && session.permissions.includes("invoice.view") && <Button type="button" variant="outline" className="justify-self-start"
      onClick={() => setReceiptSlug(snapshot.legacyReceiptSlug ?? "")}>View paid receipt</Button>}
    {bills.isError && <p role="alert">{errorMessage(bills.error, "Could not load bills.")}</p>}
    {bills.isPending && <p role="status">Loading bills…</p>}
    {bills.isSuccess && !filteredBills.length && !orderSlug && <p className="rounded-xl border bg-card p-5">No matching bills at this outlet.</p>}
    {showPlan && <section className="grid gap-2 rounded-xl border bg-card p-4">
      <h3 className="font-semibold">Order items</h3>
      {snapshot.items.map((item) => <p key={item.slug} className="flex justify-between gap-2 text-sm"><span>{item.quantity} × {item.name}</span><span>{money(item.unitPaisa * item.quantity)}</span></p>)}
      <p className="font-semibold">Subtotal {money(snapshot.subtotalPaisa)}</p>
    </section>}
    {!!filteredBills.length && <div className={orderSlug && filteredBills.length === 1 ? "grid min-w-0 items-start gap-4" : "grid min-w-0 items-start gap-4 @3xl:grid-cols-[minmax(14rem,1fr)_minmax(0,1.8fr)]"}>
      {!(orderSlug && filteredBills.length === 1) && <nav aria-label="Bills" className={billView === "card" ? "grid max-h-64 grid-cols-1 gap-2 overflow-y-auto p-1 sm:grid-cols-2 @3xl:max-h-[60dvh]" : "grid max-h-52 gap-2 overflow-y-auto p-1 @3xl:max-h-[60dvh]"}>
        {filteredBills.map((bill) => {
          const badgeTone = bill.receipt ? "success" : bill.remainingPaisa === 0 ? "info" : bill.pendingPaisa > 0 ? "warning" : "neutral";
          const badgeLabel = bill.receipt ? "Paid · Receipt" : bill.remainingPaisa === 0 ? "Paid" : bill.pendingPaisa > 0 ? "Pending" : "Open";
          const isSelected = bill.slug === active?.slug;
          return (
            <Button
              type="button"
              key={bill.slug}
              aria-pressed={isSelected}
              variant={isSelected ? "secondary" : "outline"}
              className={billView === "card"
                ? "h-auto flex-col items-start justify-between gap-2.5 rounded-xl p-3.5 text-left"
                : "h-auto min-h-14 justify-between gap-3 text-left"}
              onClick={() => {
                setSelected(bill.slug);
                detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }}
            >
              <div className="grid gap-1">
                <span className="font-medium">Order {bill.orderNumber} · Bill {bill.position}</span>
                <StatusBadge tone={badgeTone} label={badgeLabel} className="w-fit text-[10px]" />
              </div>
              <span className="font-mono tabular-nums">{money(bill.totalPaisa)}</span>
            </Button>
          );
        })}
        {!orderSlug && bills.data?.meta.pagination.nextCursor && <Button variant="outline" type="button" onClick={() => {
          setCursor(bills.data?.meta.pagination.nextCursor ?? ""); setSelected("");
        }}>Next page</Button>}
        {cursor && <Button variant="ghost" type="button" onClick={() => { setCursor(""); setSelected(""); }}>First page</Button>}
      </nav>}
      <div ref={detailRef} className="min-w-0">
        {detail.data && <BillView key={detail.data.slug} session={session} outlet={outlet} bill={detail.data} gateways={methods.data ?? null} onReceipt={handleReceiptIssued} />}
        {detail.isPending && <Skeleton className="h-56" role="status" aria-label="Loading selected bill" />}
        {detail.isError && <div role="alert" className="grid justify-items-start gap-2 text-sm">
          <p>{errorMessage(detail.error, "Could not load the selected bill.")}</p>
          <Button type="button" variant="outline" onClick={() => void detail.refetch()}>Retry</Button>
        </div>}
      </div>
    </div>}

    {planning && snapshot && <BillPlan items={snapshot.items.map((item) => ({ ...item, key: item.slug }))}
      approval={session.permissions.includes("approval.decide")} pending={build.isPending}
      error={build.isError ? errorMessage(build.error, "Could not create the bills.") : undefined} close={() => setPlanning(false)}
      save={({ groups, ...adjustments }) => build.mutate({
        endpoint: "/billing/orders/" + orderSlug + "/bills",
        body: { expectedSubtotalPaisa: snapshot.subtotalPaisa, ...adjustments, groups: groups?.map((group) => group.map(({ key, quantity }) => ({ lineSlug: key, quantity }))) },
      }, { onSuccess: () => setPlanning(false) })} />}
    {receiptSlug && receipt.isError && <p role="alert">{errorMessage(receipt.error, "Could not open the receipt.")}</p>}
    <ReceiptDialog receipt={receiptSlug ? receipt.data ?? null : null} close={() => setReceiptSlug("")} />
  </div>;
}

function BillView({ bill, session, outlet, gateways, onReceipt }: Context & {
  bill: Bill; gateways: GatewayAvailability | null; onReceipt: (slug: string) => void;
}) {
  const [tender, setTender] = useState(false);
  const [checkoutTender, setCheckoutTender] = useState<{ slug: string; method: PaymentMethod; amountPaisa: number } | null>(null);
  const [message, setMessage] = useState("");
  const [quickBusy, setQuickBusy] = useState(false);
  const cache = useQueryClient();
  const command = useCounterCommand<{ slug?: string; state?: string; providerStatus?: string; paymentStatus?: PaymentStatus; tenderSlug?: string; bill?: Bill }>(session, outlet);
  const canRecord = session.permissions.includes("payment.create");
  const canCash = session.permissions.includes("payment.capture_cash");
  const canIssue = session.permissions.includes("invoice.issue");
  const registers = useCounterQuery<Register[]>(
    session,
    outlet,
    "/counter/registers",
    !bill.receipt && bill.availablePaisa > 0 && canCash && session.permissions.includes("drawer.view")
  );
  const openDrawer = registers.data?.find((r) => r.drawer?.status === "open")?.drawer;

  async function quickPayCash() {
    if (!openDrawer || bill.availablePaisa <= 0 || quickBusy) return;
    setQuickBusy(true);
    setMessage("");
    try {
      const res = await command.mutateAsync({
        endpoint: "/billing/bills/" + bill.slug + "/tenders",
        body: {
          expectedVersion: bill.version,
          method: "cash",
          amountPaisa: bill.availablePaisa,
          drawerSlug: openDrawer.slug,
          receivedPaisa: bill.availablePaisa,
        },
      });
      const updatedVersion = res.bill?.version ?? bill.version + 1;
      const updatedRemaining = res.bill?.remainingPaisa ?? Math.max(0, bill.remainingPaisa - bill.availablePaisa);
      if (updatedRemaining === 0 && canIssue) {
        const rec = await command.mutateAsync({
          endpoint: "/billing/bills/" + bill.slug + "/receipt",
          body: { expectedVersion: updatedVersion },
        });
        if (rec.slug && session.permissions.includes("invoice.view")) onReceipt(rec.slug);
      } else {
        setMessage("Cash payment recorded.");
      }
    } catch {
      // command.error handles display
    } finally {
      setQuickBusy(false);
    }
  }

  async function quickPayOnline(provider: "esewa" | "khalti") {
    if (bill.availablePaisa <= 0 || quickBusy) return;
    setQuickBusy(true);
    setMessage("");
    try {
      const res = await command.mutateAsync({
        endpoint: "/billing/bills/" + bill.slug + "/tenders",
        body: {
          expectedVersion: bill.version,
          method: provider,
          amountPaisa: bill.availablePaisa,
        },
      });
      if (res.tenderSlug) {
        setCheckoutTender({ slug: res.tenderSlug, method: provider, amountPaisa: bill.availablePaisa });
      }
    } catch {
      // command.error handles display
    } finally {
      setQuickBusy(false);
    }
  }

  function issueReceiptNow() {
    setMessage("");
    command.mutate(
      { endpoint: "/billing/bills/" + bill.slug + "/receipt", body: { expectedVersion: bill.version } },
      {
        onSuccess: (result) => {
          if (result.slug && session.permissions.includes("invoice.view")) onReceipt(result.slug);
        },
      }
    );
  }
  return <section className="operation-panel grid gap-5 p-3.5 sm:p-5">
    <div className="operation-heading">
      <div className="grid gap-0.5">
        <h3 className="font-display text-lg font-semibold">Order {bill.orderNumber} · Bill {bill.position}</h3>
        <p className="text-xs text-muted-foreground">{bill.items.length} {bill.items.length === 1 ? "item" : "items"} · Total {money(bill.totalPaisa)}</p>
      </div>
      <div className="flex items-center gap-2">
        <StatusBadge
          tone={bill.receipt ? "success" : bill.remainingPaisa === 0 ? "info" : bill.pendingPaisa > 0 ? "warning" : "neutral"}
          label={bill.receipt ? `Paid · ${bill.receipt.number}` : bill.remainingPaisa === 0 ? "Payment completed" : bill.pendingPaisa > 0 ? "Pending verification" : "Open"}
        />
        {bill.receipt && session.permissions.includes("invoice.view") && (
          <Button type="button" size="sm" onClick={() => onReceipt(bill.receipt!.slug)}>
            <ReceiptText data-icon="inline-start" /> Show receipt
          </Button>
        )}
      </div>
    </div>

    <div className="grid min-w-0 items-start gap-5 @3xl:grid-cols-[1.05fr_1fr]">
      <div className="grid gap-3 rounded-xl border border-border/60 bg-background/50 p-4">
        <h4 className="text-sm font-semibold">Order summary</h4>
        <ul className="grid gap-2 text-sm">
          {bill.items.map((line) => (
            <li key={line.lineSlug} className="flex items-baseline justify-between gap-3 border-b border-border/40 pb-2 last:border-b-0 last:pb-0">
              <span className="min-w-0">
                <span className="font-medium">{line.quantity} × {line.name}</span>
                {line.variant && <span className="text-xs text-muted-foreground"> · {line.variant}</span>}
              </span>
              <span className="shrink-0 font-mono tabular-nums">{money(line.quantity * line.unitPaisa)}</span>
            </li>
          ))}
        </ul>
        <dl className="grid gap-1.5 border-t border-border/60 pt-3 text-sm tabular-nums">
          <Amount label="Subtotal" value={bill.subtotalPaisa} />
          {bill.discountPaisa > 0 && <Amount label="Discount" value={-bill.discountPaisa} />}
          {bill.chargePaisa > 0 && <Amount label="Service charge" value={bill.chargePaisa} />}
          <div className="border-t border-border/40 pt-1.5 font-semibold">
            <Amount label="Bill total" value={bill.totalPaisa} />
          </div>
        </dl>
      </div>

      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-2 @xl:grid-cols-3">
          <div className="rounded-lg border border-border/60 bg-background/50 p-3">
            <p className="text-[11px] text-muted-foreground">Confirmed</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">{money(bill.collectedPaisa)}</p>
          </div>
          <div className="rounded-lg border border-border/60 bg-background/50 p-3">
            <p className="text-[11px] text-muted-foreground">Pending</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-status-warning-fg">{money(bill.pendingPaisa)}</p>
          </div>
          <div className="col-span-2 rounded-lg border border-primary/25 bg-accent p-3 @xl:col-span-1">
            <p className="text-[11px] text-muted-foreground">Amount due</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">{money(bill.remainingPaisa)}</p>
          </div>
        </div>

        {!!bill.tenders.length && (
          <div className="grid gap-2">
            <h4 className="text-sm font-semibold">Payments</h4>
            {bill.tenders.map((payment) => {
              const statusText = payment.paymentStatus ? paymentStatusLabels[payment.paymentStatus] : payment.status;
              const statusTone = payment.status === "confirmed" ? "success" : payment.status === "failed" ? "danger" : "warning";
              return (
                <div key={payment.slug} className="grid gap-2.5 rounded-xl border border-border/70 bg-background/50 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{tenderLabel[payment.method]}</span>
                      <span className="font-mono font-semibold tabular-nums">{money(payment.amountPaisa)}</span>
                      <StatusBadge tone={statusTone} label={statusText} className="text-[10px]" />
                      {payment.changePaisa > 0 && (
                        <span className="text-xs text-muted-foreground">Change {money(payment.changePaisa)}</span>
                      )}
                    </div>
                    {payment.status === "pending" && canRecord && (
                      <div className="flex flex-wrap gap-1.5">
                        {canOpenPaymentCheckout(payment.paymentStatus) && (
                          <Button type="button" variant="outline" size="sm" onClick={() => setCheckoutTender(payment)}>
                            {payment.method === "esewa" ? <><QrCode data-icon="inline-start" /> Payment QR</> : `Open ${tenderLabel[payment.method]} checkout`}
                          </Button>
                        )}
                        {payment.paymentStatus === "requires_review" && session.permissions.includes("payment.review") && (
                          <Link
                            className={buttonVariants({ variant: "outline", size: "sm" })}
                            to={`/outlets/${outlet}/payment-reviews?tender=${encodeURIComponent(payment.slug)}`}
                          >
                            Review payment
                          </Link>
                        )}
                        {(payment.method !== "khalti" || payment.reference) && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={command.isPending}
                            onClick={() => {
                              setMessage("");
                              command.mutate({ endpoint: "/billing/tenders/" + payment.slug + "/verify", body: {} }, {
                                onSuccess: (result) => {
                                  setMessage(
                                    result.paymentStatus === "requires_review"
                                      ? paymentReviewGuidance
                                      : result.state === "confirmed"
                                        ? `${tenderLabel[payment.method]} payment verified.`
                                        : result.state === "failed"
                                          ? "Provider cancelled this tender."
                                          : "Provider status: " + (result.providerStatus ?? "pending") + ". The amount remains reserved."
                                  );
                                },
                              });
                            }}
                          >
                            <Clock className="size-3.5" aria-hidden="true" />
                            Verify status
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                  {payment.paymentStatus === "requires_review" && (
                    <div className="flex items-start gap-2 rounded-lg border border-status-warning-border/40 bg-status-warning-bg p-2.5 text-xs text-muted-foreground">
                      <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-status-warning-fg" aria-hidden="true" />
                      <span>{paymentReviewGuidance}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {message && <p role="status" className="rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-sm">{message}</p>}
        {command.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(command.error, "Could not update this bill.")}</p>}

        <div className="flex flex-wrap gap-2 pt-1">
          {!bill.receipt && bill.availablePaisa > 0 && canRecord && canCash && openDrawer && (
            <Button type="button" disabled={quickBusy || command.isPending} onClick={() => void quickPayCash()}>
              <Banknote className="size-4" aria-hidden="true" />
              {quickBusy ? "Processing…" : bill.availablePaisa === bill.remainingPaisa && canIssue ? `Pay cash & receipt (${money(bill.availablePaisa)})` : `Quick cash (${money(bill.availablePaisa)})`}
            </Button>
          )}
          {!bill.receipt && bill.availablePaisa > 0 && canRecord && gateways?.esewa && (
            <Button type="button" variant="outline" disabled={quickBusy || command.isPending} onClick={() => void quickPayOnline("esewa")}>
              <QrCode className="size-4" aria-hidden="true" />
              Pay online · eSewa
            </Button>
          )}
          {!bill.receipt && bill.availablePaisa > 0 && canRecord && gateways?.khalti && (
            <Button type="button" variant="outline" disabled={quickBusy || command.isPending} onClick={() => void quickPayOnline("khalti")}>
              <CreditCard className="size-4" aria-hidden="true" />
              Pay online · Khalti
            </Button>
          )}
          {!bill.receipt && bill.availablePaisa > 0 && canRecord && (
            <Button type="button" variant={canCash && openDrawer ? "outline" : "default"} onClick={() => setTender(true)}>
              <CreditCard className="size-4" aria-hidden="true" /> {canCash && openDrawer ? "Split / other method" : "Add payment"}
            </Button>
          )}
          {!bill.receipt && !bill.remainingPaisa && canIssue && (
            <Button type="button" disabled={command.isPending} onClick={issueReceiptNow}>
              <ReceiptText className="size-4" aria-hidden="true" /> Issue receipt
            </Button>
          )}
          {bill.receipt && session.permissions.includes("invoice.view") && (
            <Button type="button" variant="outline" onClick={() => onReceipt(bill.receipt!.slug)}>View receipt</Button>
          )}
          {session.permissions.includes("invoice.view") && (
            <Link to={"/outlets/" + outlet + "/history"} className={buttonVariants({ variant: "ghost" })}>Receipt history</Link>
          )}
        </div>
      </div>
    </div>
    {tender && <TenderDialog session={session} outlet={outlet} bill={bill} gateways={gateways} close={() => setTender(false)}
      onReserved={(slug, method, amountPaisa) => setCheckoutTender({ slug, method, amountPaisa })} />}
    {checkoutTender && <GatewayCheckoutDialog session={session} outlet={outlet} {...checkoutTender} close={() => {
      setCheckoutTender(null);
      void cache.invalidateQueries({ queryKey: [...counterKey(session, outlet), "/billing/bills/" + bill.slug] });
    }} />}
  </section>;
}

function Amount({ label, value }: { label: string; value: number }) {
  return <div className="flex justify-between gap-2"><dt>{label}</dt><dd className="font-medium">{money(value)}</dd></div>;
}

function TenderDialog({ session, outlet, bill, gateways, close, onReserved }: Context & {
  bill: Bill; gateways: GatewayAvailability | null; close: () => void;
  onReserved: (slug: string, method: PaymentMethod, amountPaisa: number) => void;
}) {
  const canCash = session.permissions.includes("payment.capture_cash");
  const [method, setMethod] = useState<PaymentMethod>(canCash ? "cash" : "card_terminal");
  const [receivedInput, setReceivedInput] = useState("");
  const [error, setError] = useState("");
  const orderVersion = useState(bill.version)[0];
  const registers = useCounterQuery<Register[]>(session, outlet, "/counter/registers", method === "cash" && session.permissions.includes("drawer.view"));
  const command = useCounterCommand<{ tenderSlug: string; bill: Bill }>(session, outlet);
  const drawers = (registers.data ?? []).flatMap((register) => register.drawer?.status === "open" ? [{ value: register.drawer.slug, label: register.name }] : []);
  const stale = orderVersion !== bill.version;
  const gatewaySelected = isGatewayMethod(method);
  const enabledGateways = gatewayProviders.filter((provider) => gateways?.[provider]);

  return <OperationDialog title="Checkout and split tender" wide confirm={method === "esewa" ? "Generate payment QR" : gatewaySelected ? "Reserve payment" : "Record payment"} description={`${money(bill.availablePaisa)} is available to collect on this bill.`} open pending={command.isPending}
    disabled={stale || (method === "cash" && !drawers.length)}
    error={stale ? "This bill changed. Reopen the payment form." : error || (command.isError ? errorMessage(command.error, "Could not record payment.") : undefined)}
    onOpenChange={(open) => { if (!open) close(); }}
    submit={(form) => {
      const amountPaisa = parseCash(String(form.get("amount") ?? ""));
      const receivedPaisa = parseCash(String(form.get("received") || form.get("amount") || ""));
      if (!amountPaisa || amountPaisa > bill.availablePaisa || (method === "cash" && (receivedPaisa === null || receivedPaisa < amountPaisa))) {
        setError("Enter a positive amount within the available balance and enough cash received.");
        return;
      }
      setError("");
      command.mutate({
        endpoint: "/billing/bills/" + bill.slug + "/tenders", body: {
          expectedVersion: orderVersion, method, amountPaisa,
          ...(method === "cash" ? { drawerSlug: form.get("drawer"), receivedPaisa }
            : gatewaySelected ? {} : { reference: String(form.get("reference") ?? "").trim() }),
        }
      }, {
        onSuccess: (result) => {
          close();
          if (method === "esewa") onReserved(result.tenderSlug, method, amountPaisa);
        }
      });
    }}>
    <div className="grid min-w-0 items-start gap-4 md:grid-cols-2">
      <section className="grid gap-3 rounded-lg border bg-muted p-4" aria-label="Bill summary">
        <h3 className="font-display font-semibold">Order {bill.orderNumber} · Bill {bill.position}</h3>
        <ul className="grid gap-2">{bill.items.map((item) => <li key={item.lineSlug} className="flex justify-between gap-2 border-b pb-2 text-sm">
          <span>{item.quantity} × {item.name}</span><span className="shrink-0 font-mono">{money(item.quantity * item.unitPaisa)}</span>
        </li>)}</ul>
        <dl className="grid gap-2"><Amount label="Total" value={bill.totalPaisa} /><Amount label="Collected" value={bill.collectedPaisa} /><Amount label="Available to collect" value={bill.availablePaisa} /></dl>
      </section>
      <div className="grid gap-3">
        <div className="grid gap-1.5">
          <span className="text-sm font-medium">Payment method</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Payment method">
            {canCash && (
              <Button type="button" size="sm" variant={method === "cash" ? "default" : "outline"} onClick={() => setMethod("cash")}>
                Cash
              </Button>
            )}
            <Button type="button" size="sm" variant={method === "card_terminal" ? "default" : "outline"} onClick={() => setMethod("card_terminal")}>
              Card
            </Button>
            <Button type="button" size="sm" variant={method === "bank_transfer" ? "default" : "outline"} onClick={() => setMethod("bank_transfer")}>
              Bank transfer
            </Button>
            {enabledGateways.map((provider) => (
              <Button
                key={provider}
                type="button"
                size="sm"
                variant={method === provider ? "default" : "outline"}
                onClick={() => setMethod(provider)}
              >
                {tenderLabel[provider]}
              </Button>
            ))}
          </div>
        </div>
        <TextField name="amount" label="Amount to apply (NPR)" defaultValue={(bill.availablePaisa / 100).toFixed(2)} />
        {method === "cash" && <>
          {drawers.length ? <ChoiceField name="drawer" label="Cash drawer" options={drawers} /> : <p className="text-sm">Open a drawer at the cash counter first.</p>}
          <div className="grid gap-1.5">
            <Field>
              <FieldLabel htmlFor="tender-received">Cash received (defaults to amount)</FieldLabel>
              <Input
                id="tender-received"
                name="received"
                value={receivedInput}
                onChange={(e) => setReceivedInput(e.target.value)}
              />
            </Field>
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="xs" variant="outline" onClick={() => setReceivedInput((bill.availablePaisa / 100).toFixed(2))}>
                Exact
              </Button>
              {[500, 1000, 2000, 5000].map((npr) => (
                <Button key={npr} type="button" size="xs" variant="outline" onClick={() => setReceivedInput(String(npr))}>
                  Rs {npr}
                </Button>
              ))}
            </div>
          </div>
        </>}
        {method !== "cash" && !gatewaySelected && <>
          <p className="text-sm text-muted-foreground">Confirm the transaction on the terminal or bank before recording it.</p>
          <TextField name="reference" label="Transaction reference" maxLength={100} />
        </>}
        {gatewaySelected && <p className="text-sm text-muted-foreground">This reserves the amount for {tenderLabel[method]}. Verify the provider status after payment.</p>}
      </div></div>
  </OperationDialog>;
}
