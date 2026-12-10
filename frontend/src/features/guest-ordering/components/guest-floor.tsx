import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger } from "@/components/ui/dialog";
import type { Session } from "@/features/auth/types/session.types";
import { money } from "@/lib/money";
import { useCounterQuery,useCounterCommand } from "@/features/pos/hooks/use-counter";
import { type Product } from "@/features/catalog/types/menu.types";
import { type SaleItem } from "@/features/pos/types/sale.types";
import { errorMessage } from "@/lib/api";
import { OperationDialog } from "@/components/dialogs/operation-dialog";

export function TableMenuCode({ session, outlet, table }: { session: Session; outlet: string; table: { slug: string; name: string; version: number } }) {
  const [open, setOpen] = useState(false);
  const link = useCounterCommand<{ token: string }>(session, outlet);
  const url = link.data ? new URL("/guest/menu#" + link.data.token, window.location.origin).toString() : undefined;
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger render={<Button size="sm" type="button" variant="outline" />}><QrCode data-icon="inline-start" /> Menu QR</DialogTrigger>
    <DialogContent className="grid gap-3">
      <DialogHeader>
        <DialogTitle>{table.name} menu QR</DialogTitle>
        <DialogDescription>This link is for the seated party. Moving or releasing the table closes the link.</DialogDescription>
      </DialogHeader>
      {url ? <div className="grid justify-items-start gap-2">
        <QRCodeSVG value={url} title={table.name + " menu QR"} size={196} marginSize={4} />
        <a href={url} target="_blank" rel="noreferrer" className="break-all text-sm text-primary underline">Open guest menu</a>
        <input readOnly aria-label="Guest menu link" value={url} onFocus={(event) => event.currentTarget.select()} className="w-full rounded border bg-background p-2 text-xs" />
      </div> : <Button type="button" disabled={link.isPending} onClick={() => link.mutate({
        endpoint: "/floor/tables/" + table.slug + "/menu-link", body: { expectedVersion: table.version },
      })}>{link.isPending ? "Generating…" : "Generate guest link"}</Button>}
      {link.isError && <p role="alert">{errorMessage(link.error, "Could not generate the link.")}</p>}
    </DialogContent>
  </Dialog>;
}

type GuestRequest = { slug: string; tableName: string; createdAt: string; totalPaisa: number; items: SaleItem[] };
export function GuestRequests({ session, outlet }: { session: Session; outlet: string }) {
  const query = useCounterQuery<GuestRequest[]>(session, outlet, "/floor/guest-orders", true, 5_000);
  const menu = useCounterQuery<Product[]>(session, outlet, "/counter/menu", session.permissions.includes("catalog.read"));
  const resolve = useCounterCommand<{ slug: string }>(session, outlet);
  const [decision, setDecision] = useState<{ item: GuestRequest; action: "accept" | "reject" }>();
  return <section className="grid gap-2" aria-label="Guest requests">
    <h2 className="text-lg font-semibold">Guest requests</h2>
    {query.isError && <p role="alert">Could not load guest requests.</p>}
    {query.isSuccess && !query.data.length && <p className="text-sm text-muted-foreground">No guest requests awaiting review.</p>}
    {query.data?.map((item) => <article key={item.slug} className="grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_auto]">
      <div className="grid gap-1">
        <h3 className="font-semibold">{item.tableName} · {money(item.totalPaisa)}</h3>
        <ul className="text-sm text-muted-foreground">{item.items.map((line, index) => {
          const product = menu.data?.find(({ slug }) => slug === line.productSlug);
          const option = product?.variants.find(({ slug }) => slug === line.variantSlug);
          const addons = product?.modifiers.filter(({ slug }) => line.modifierOptionSlugs.includes(slug)).map(({ name }) => name) ?? [];
          return <li key={index}>{line.quantity} × {product?.name ?? line.productSlug}{[option?.name, ...addons, line.notes].filter(Boolean).map((detail) => " · " + detail).join("")}</li>;
        })}</ul>
      </div>
      <div className="flex items-start gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => { resolve.reset(); setDecision({ item, action: "reject" }); }}>Decline</Button>
        <Button type="button" size="sm" onClick={() => { resolve.reset(); setDecision({ item, action: "accept" }); }}>Accept</Button>
      </div>
    </article>)}
    {decision && <OperationDialog title={decision.action === "accept" ? "Accept guest request" : "Decline guest request"}
      description={decision.action === "accept" ? `Send ${decision.item.tableName}’s order to preparation.` : `Decline the request for ${decision.item.tableName}.`}
      open pending={resolve.isPending} error={resolve.isError ? errorMessage(resolve.error, "Could not resolve the request.") : undefined}
      onOpenChange={(open) => { if (!open) setDecision(undefined); }}
      submit={() => resolve.mutate({ endpoint: "/floor/guest-orders/" + decision.item.slug + "/resolve", body: { action: decision.action } },
        { onSuccess: () => setDecision(undefined) })} />}
  </section>;
}
