import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download,Printer,ReceiptText,ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Alert,AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs,TabsList,TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import type { Session } from "@/features/auth/types/session.types";
import { counterKey } from "@/features/pos/hooks/use-counter";
import { money } from "@/lib/money";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/api";
import { tenderLabel,type PaymentMethod } from "@/features/billing/types/billing.types";
import { fiscalService } from "@/features/billing/api/fiscal.api";
import { type FiscalPreview } from "@/features/billing/types/fiscal.types";

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <div className={cn("flex min-w-0 justify-between gap-3", strong && "font-bold")}>
    <dt className="min-w-0 wrap-break-word">{label}</dt><dd className="min-w-0 text-right wrap-break-word">{value}</dd>
  </div>;
}

function localTime(value: string, timeZone: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short", timeZone }).format(new Date(value));
}

function ThermalPaper({ data, source }: { data: FiscalPreview; source: boolean }) {
  const { issuer, receipt, totals, original, refund, cbms } = data;
  return <article aria-label={source ? "Source receipt preview" : "Fiscal document preview"}
    className="mx-auto grid w-full max-w-[26rem] gap-4 bg-receipt-paper px-4 py-6 font-mono text-xs leading-relaxed text-receipt-ink shadow-md sm:px-6">
    <header className="text-center">
      <h3 className="text-base font-bold wrap-break-word">{issuer.name}</h3>
      <p>{issuer.outlet}</p>
      {issuer.header && <p className="whitespace-pre-line">{issuer.header}</p>}
      {!source && <p>Seller PAN {issuer.pan}</p>}
    </header>
    <div className="border-y border-dashed border-current/35 py-3 text-center">
      <p className="text-sm font-bold uppercase">{source ? "Payment receipt" : data.kind === "credit_note" ? "Credit note" : "Tax invoice"}</p>
      <p className="wrap-break-word">{source ? receipt.number : data.number}</p>
    </div>
    <dl className="grid gap-1">
      {source ? <Line label="Issued" value={localTime(receipt.issuedAt, issuer.timeZone)} /> : <>
        <Line label="Nepali date" value={data.date} />
        <Line label="Fiscal year" value={data.fiscalYear} />
        <Line label="Source receipt" value={receipt.number} />
        <Line label="Buyer" value={data.buyer.name} />
        {data.buyer.pan && <Line label="Buyer PAN" value={data.buyer.pan} />}
      </>}
      <Line label="Order" value={receipt.orderNumber} />
      {!source && original && <Line label="Original invoice" value={original.number} />}
    </dl>
    {!source && refund ? <section className="grid gap-1 border-y border-dashed border-current/35 py-3">
      <h4 className="font-bold">Recorded refund</h4>
      <p className="wrap-break-word">{refund.reason}</p>
      <p>{tenderLabel[refund.method as PaymentMethod] ?? refund.method} · {money(refund.amountPaisa)}</p>
    </section> : <ul aria-label="Itemized sale" className="grid gap-2 border-y border-dashed border-current/35 py-3">
      {receipt.items.map((item) => <li key={item.slug} className="flex justify-between gap-2">
        <div className="min-w-0 wrap-break-word">{item.quantity} × {item.name}
          <p className="text-receipt-muted">{[item.variant, ...item.modifierNames].filter(Boolean).join(", ")}</p>
        </div>
        <span className="shrink-0 tabular-nums">{money(item.unitPaisa * item.quantity)}</span>
      </li>)}
    </ul>}
    <dl className="grid gap-1 tabular-nums">
      {(source || !refund) && <>
        <Line label="Subtotal" value={money(receipt.subtotalPaisa ?? receipt.totalPaisa)} />
        {!!receipt.discountPaisa && <Line label="Discount" value={money(-receipt.discountPaisa)} />}
        {!!receipt.chargePaisa && <Line label="Service charge" value={money(receipt.chargePaisa)} />}
      </>}
      {!source && <>
        <Line label="Taxable sales" value={money(totals.taxablePaisa)} />
        <Line label="VAT" value={money(totals.vatPaisa)} />
        <Line label="Exempt sales" value={money(totals.exemptPaisa)} />
      </>}
      <Line label={data.kind === "credit_note" && !source ? "Total credit" : "Total"} value={money(source ? receipt.totalPaisa : totals.totalPaisa)} strong />
    </dl>
    {(source || !refund) && <dl className="grid gap-1 border-t border-dashed border-current/35 pt-3">
      {receipt.billSlug ? receipt.tenders?.map((payment) =>
        <Line key={payment.slug} label={tenderLabel[payment.method] ?? payment.method} value={money(payment.amountPaisa)} />)
        : <Line label="Cash received" value={money(receipt.tenderedPaisa)} />}
      {!!receipt.changePaisa && <Line label="Change" value={money(receipt.changePaisa)} />}
      {source && !!receipt.refundedPaisa && <Line label="Refunded" value={money(receipt.refundedPaisa)} />}
    </dl>}
    {!source && <footer className="grid justify-items-center gap-2 border-t border-dashed border-current/35 pt-4 text-center">
      <p>CBMS {cbms.status}{cbms.code !== null && ` · ${cbms.code}`}</p>
      <QRCodeSVG value={data.referenceCode} size={100} marginSize={4} title="Cafe Pos document reference" />
      <p>Cafe Pos document reference</p>
    </footer>}
    {issuer.footer && <p className="text-center whitespace-pre-line">{issuer.footer}</p>}
  </article>;
}

export function FiscalPreviewPanel({ session, outlet, slug, canSubmit, submit }: {
  session: Session; outlet: string; slug: string; canSubmit: boolean; submit: () => void;
}) {
  const [view, setView] = useState<"document" | "receipt">("document");
  const [exporting, setExporting] = useState<"thermal" | "a4">();
  const query = useQuery({
    queryKey: [...counterKey(session, outlet), "fiscal", slug],
    queryFn: ({ signal }) => fiscalService.preview(outlet, slug, signal),
  });
  const data = query.data;
  const canExport = data?.integrity === "matched";

  async function exportPdf(format: "thermal" | "a4") {
    if (!canExport || exporting) return;
    setExporting(format);
    try {
      const blob = await fiscalService.pdf(outlet, slug, format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${slug}-${format}.pdf`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (error) {
      toast.add({ title: errorMessage(error, "Could not download the fiscal PDF."), type: "error" });
    } finally {
      setExporting(undefined);
    }
  }

  if (query.isPending) return <Skeleton className="h-64" role="status" aria-label="Loading fiscal preview" />;
  if (query.isError || !data) return <Alert variant="destructive"><AlertDescription>
    {errorMessage(query.error, "Could not load this fiscal preview.")}
    <Button size="sm" variant="outline" onClick={() => void query.refetch()}>Retry</Button>
  </AlertDescription></Alert>;
  return <section aria-label="Fiscal invoice and receipt" className="grid min-w-0 gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold wrap-break-word">{data.kind === "credit_note" ? "Credit note" : "Tax invoice"} {data.number}</h2>
        <p className="text-sm text-muted-foreground">Linked receipt {data.receipt.number} · Order {data.receipt.orderNumber}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={!canExport || Boolean(exporting)} onClick={() => void exportPdf("thermal")}>
          <Printer data-icon="inline-start" aria-hidden />{exporting === "thermal" ? "Preparing…" : "Download 80 mm PDF"}
        </Button>
        <Button disabled={!canExport || Boolean(exporting)} onClick={() => void exportPdf("a4")}>
          <Download data-icon="inline-start" aria-hidden />{exporting === "a4" ? "Preparing…" : "Download A4 PDF"}
        </Button>
      </div>
    </div>
    {!canExport && <Alert variant="destructive"><AlertDescription>
      This fiscal document does not match its source records. PDF export is unavailable until reconciled.
    </AlertDescription></Alert>}
    <div className="grid min-w-0 items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(17rem,0.9fr)]">
      <Card className="min-w-0">
        <CardContent className="grid min-w-0 gap-4">
          <Tabs value={view} onValueChange={(value) => setView(value === "receipt" ? "receipt" : "document")}>
            <TabsList aria-label="Receipt preview type">
              <TabsTrigger value="document">Fiscal document</TabsTrigger><TabsTrigger value="receipt">Source receipt</TabsTrigger>
            </TabsList>
          </Tabs>
          <ThermalPaper data={data} source={view === "receipt"} />
        </CardContent>
      </Card>
      <div className="grid gap-3">
        <Card size="sm">
          <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="size-4" aria-hidden /> CBMS submission</CardTitle>
            <CardDescription>Recorded Inland Revenue Department response</CardDescription></CardHeader>
          <CardContent className="grid gap-3">
            <Badge className="capitalize" variant={data.cbms.status === "review" ? "destructive" : "outline"}>{data.cbms.status}</Badge>
            <dl className="grid gap-2 text-sm">
              <Line label="Response code" value={data.cbms.code?.toString() ?? "—"} />
              <Line label="Submitted" value={data.cbms.submittedAt ? localTime(data.cbms.submittedAt, data.issuer.timeZone) : "—"} />
              <Line label="Prepared by" value={data.preparedBy} />
              <Line label="Prepared" value={localTime(data.createdAt, data.issuer.timeZone)} />
            </dl>
            {canSubmit && data.cbms.status === "queued" && <Button onClick={submit}>Submit to CBMS</Button>}
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader><CardTitle className="flex items-center gap-2"><ReceiptText className="size-4" aria-hidden /> Receipt references</CardTitle></CardHeader>
          <CardContent><dl className="grid gap-2 text-sm">
            <Line label="Source receipt" value={data.receipt.number} />
            <Line label="Order" value={data.receipt.orderNumber} />
            {data.original && <Line label="Original fiscal invoice" value={data.original.number} />}
            {data.refund && <Line label="Refund amount" value={money(data.refund.amountPaisa)} />}
          </dl></CardContent>
        </Card>
      </div>
    </div>
  </section>;
}
