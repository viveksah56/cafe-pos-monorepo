import { useEffect,useRef,useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/common/error-state";
import { KpiCard } from "@/components/common/kpi-card";
import { StatStrip } from "@/components/common/stat-strip";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card";
import type { Session } from "@/features/auth/types/session.types";
import { counterKey,useCounterCommand } from "@/features/pos/hooks/use-counter";
import { money,parseCash } from "@/lib/money";
import { OperationDialog,TextField } from "@/components/dialogs/operation-dialog";
import { RecordsTable } from "@/components/data-table/records-table";
import { errorMessage } from "@/lib/api";
import { fiscalService } from "@/features/billing/api/fiscal.api";
import { type FiscalDocument } from "@/features/billing/types/fiscal.types";
import { FiscalPreviewPanel } from "@/features/billing/components/fiscal-preview";

type Action = { kind: "prepare" } | { kind: "send"; document: FiscalDocument };

export function FiscalPage({ session, outlet }: { session: Session; outlet: string }) {
  const [action, setAction] = useState<Action>();
  const [validation, setValidation] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string>();
  const inspector = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const canPreview = session.permissions.includes("invoice.view");
  const canSubmit = session.permissions.includes("fiscal.submit");
  const command = useCounterCommand<{ slug: string; status: string }>(session, outlet);
  const query = useQuery({
    queryKey: [...counterKey(session, outlet), "fiscal"],
    queryFn: ({ signal }) => fiscalService.list(outlet, signal),
  });
  const live = query.data?.meta.liveEnabled === true;
  const canPrepare = query.data?.meta.preparationEnabled === true && session.permissions.includes("fiscal.prepare");
  const documents = query.data?.data ?? [];
  const selected = selectedSlug
    ? documents.find(({ slug }) => slug === selectedSlug)
    : documents.find(({ status }) => status === "review") ?? documents[0];

  useEffect(() => {
    if (selectedSlug && canPreview) preview.current?.focus();
  }, [canPreview, selectedSlug]);

  function start(next: Action) {
    command.reset();
    setValidation("");
    setAction(next);
  }

  return <div className="grid gap-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <StatusBadge tone={live ? "success" : "neutral"} dot>{live ? "CBMS submission enabled" : "CBMS submission disabled"}</StatusBadge>
      {canPrepare && <Button type="button" size="sm" onClick={() => start({ kind: "prepare" })}>Prepare fiscal document</Button>}
    </div>
    {query.data && !canPrepare && <p className="text-sm text-muted-foreground">Existing documents are available. New fiscal documents require approved financial snapshots.</p>}
    {query.isPending && <p role="status" className="text-sm text-muted-foreground">Loading fiscal records…</p>}
    {query.isError && <ErrorState title="Could not load fiscal records" message={errorMessage(query.error, "Could not load fiscal records.")} onRetry={() => void query.refetch()} />}
    {query.data && <StatStrip columns={3} aria-label="Status of recent fiscal documents">
      <KpiCard label="Awaiting submission" value={documents.filter(({ status }) => status === "queued").length} tone="info" />
      <KpiCard label="Acknowledged" value={documents.filter(({ status }) => status === "acknowledged").length} tone="primary" />
      <KpiCard label="Needs review" value={documents.filter(({ status }) => status === "review").length} tone="danger" />
    </StatStrip>}
    {selectedSlug && selected && canPreview && <div id="fiscal-preview" ref={preview} tabIndex={-1} className="min-w-0 scroll-mt-20">
      <div className="mb-3 flex justify-end">
        <Button variant="ghost" size="sm" onClick={() => setSelectedSlug(undefined)}>Close preview</Button>
      </div>
      <FiscalPreviewPanel key={selected.slug}
        session={session} outlet={outlet} slug={selected.slug} canSubmit={live && canSubmit}
        submit={() => start({ kind: "send", document: selected })} />
    </div>}
    {query.data && <div className="grid min-w-0 items-start gap-4 @5xl:grid-cols-[minmax(0,1fr)_18rem]">
      <RecordsTable title="Recent fiscal documents" rows={documents} rowKey={(row) => row.slug} empty="No fiscal documents are prepared."
        columns={[
          { accessorKey: "number", header: "Document" },
          { accessorKey: "kind", header: "Kind", cell: ({ row }) => row.original.kind === "invoice" ? "Invoice" : "Credit note" },
          { accessorKey: "date", header: "Nepali date" },
          { accessorKey: "receipt", header: "Source receipt" },
          {
            accessorKey: "status", header: "Status", cell: ({ row }) => <Badge variant={row.original.status === "review" ? "destructive" : "outline"}>
              {row.original.status}{row.original.cbmsCode !== null && " · " + row.original.cbmsCode}
            </Badge>
          },
          {
            id: "inspect", header: "Details", cell: ({ row }) => <Button type="button" variant="ghost" size="sm"
              aria-controls={canPreview ? "fiscal-preview" : "fiscal-document-details"}
              aria-pressed={selectedSlug === row.original.slug}
              onClick={() => {
                setSelectedSlug(row.original.slug);
                if (!canPreview) inspector.current?.focus();
                else if (selectedSlug === row.original.slug) preview.current?.focus();
              }}>{canPreview ? "Preview" : "Inspect"}</Button>
          },
        ]} />
      {selected && <Card size="sm" id="fiscal-document-details" ref={inspector} tabIndex={-1} aria-label="Selected fiscal document">
        <CardHeader>
          <CardTitle>{selected.status === "review" ? "CBMS discrepancy" : "Document details"}</CardTitle>
          <CardDescription>{selected.number} · {selected.receipt}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Badge variant={selected.status === "review" ? "destructive" : "outline"}>
            {selected.status}{selected.cbmsCode !== null && " · " + selected.cbmsCode}
          </Badge>
          <dl className="grid gap-2 text-sm">
            {[
              ["Taxable sales", money(selected.taxablePaisa)], ["VAT", money(selected.vatPaisa)],
              ["Exempt sales", money(selected.exemptPaisa)],
              ["Submitted", selected.submittedAt ? new Date(selected.submittedAt).toLocaleString() : "—"],
            ].map(([label, value]) => <div key={label} className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">{label}</dt><dd className="font-mono">{value}</dd>
            </div>)}
          </dl>
          {live && selected.status === "queued" && canSubmit &&
            <Button type="button" variant="outline" size="sm" onClick={() => start({ kind: "send", document: selected })}>Submit to CBMS</Button>}
        </CardContent>
      </Card>}
    </div>}
    {action && <OperationDialog title={action.kind === "prepare" ? "Prepare fiscal document" : "Submit to CBMS"}
      description={action.kind === "prepare" ? "Save an invoice draft, or enter its refund slug to prepare the corresponding credit note."
        : "Send document " + action.document.number + " under the configured taxpayer profile."}
      open pending={command.isPending} error={validation || (command.isError ? errorMessage(command.error, "Could not save the fiscal operation.") : undefined)}
      onOpenChange={(open) => { if (!open) setAction(undefined); }}
      submit={(form) => {
        if (action.kind === "send") {
          command.mutate({ endpoint: "/billing/fiscal/" + action.document.slug + "/submit", body: {} }, { onSuccess: () => setAction(undefined) });
          return;
        }
        const value = (key: string) => String(form.get(key) ?? "").trim();
        const taxablePaisa = parseCash(value("taxable") || "0");
        const vatPaisa = parseCash(value("vat") || "0");
        const exemptPaisa = parseCash(value("exempt") || "0");
        if (taxablePaisa === null || vatPaisa === null || exemptPaisa === null) {
          setValidation("Use valid amounts in NPR with at most two decimal places.");
          return;
        }
        command.mutate({
          endpoint: "/billing/fiscal", body: {
            receiptSlug: value("receipt"), refundSlug: value("refund") || undefined,
            sellerPan: value("seller"), buyerPan: value("buyer"), buyerName: value("buyerName"),
            fiscalYear: value("year"), documentNumber: value("number"), documentDate: value("date"),
            taxablePaisa, vatPaisa, exemptPaisa,
          }
        }, { onSuccess: () => setAction(undefined) });
      }}>
      {action.kind === "prepare" && <>
        <div className="grid gap-2 sm:grid-cols-2"><TextField name="receipt" label="Receipt slug" /><TextField name="refund" label="Refund slug for credit note" required={false} /></div>
        <div className="grid gap-2 sm:grid-cols-2"><TextField name="seller" label="Seller PAN" maxLength={9} /><TextField name="buyer" label="Buyer PAN" maxLength={9} required={false} /></div>
        <TextField name="buyerName" label="Buyer name" maxLength={160} />
        <div className="grid gap-2 sm:grid-cols-2"><TextField name="year" label="Fiscal year (YYYY.YYY)" /><TextField name="date" label="Nepali date (YYYY.MM.DD)" /></div>
        <TextField name="number" label="Approved document number" maxLength={50} />
        <div className="grid gap-2 sm:grid-cols-3">
          <TextField name="taxable" label="Taxable base (NPR)" required={false} />
          <TextField name="vat" label="VAT (NPR)" required={false} />
          <TextField name="exempt" label="Exempt sales (NPR)" required={false} />
        </div>
      </>}
    </OperationDialog>}
  </div>;
}
