import { FeatureGuard } from "@/features/subscriptions/components/entitlement-controls";
import { NativeSelect,NativeSelectOption } from "@/components/ui/native-select";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Session } from "@/features/auth/types/session.types";
import { money,parseCash } from "@/lib/money";
import { useCounterCommand,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { useOutlets } from "@/features/outlets/hooks/use-outlets";
import { errorMessage } from "@/lib/api";
import { ChoiceField,OperationDialog,TextField } from "@/components/dialogs/operation-dialog";

type Item = { slug: string; name: string; unit: string };
type Supplier = { slug: string; name: string; contact: string | null };
type Line = { stockSlug: string; name: string; unit: string; quantity: number; receivedQuantity: number; costPaisa: number };
type Purchase = { slug: string; supplier: string; status: string; version: number; note: string | null; lines: Line[] };
type Transfer = {
  slug: string; status: string; version: number; quantity: number; direction: "incoming" | "outgoing";
  source: { item: string; outlet: string; unit: string }; destination: { item: string; outlet: string; unit: string };
};
type Transition = { slug: string; version: number; action: string; label: string; description: string };

export function PurchasingPage({ session, outlet }: { session: Session; outlet: string }) {
  const can = (grant: string) => session.permissions.includes(grant);
  const suppliers = useCounterQuery<Supplier[]>(session, outlet, "/purchasing/suppliers");
  const purchases = useCounterQuery<Purchase[]>(session, outlet, "/purchasing/orders");
  const stock = useCounterQuery<Item[]>(session, outlet, "/inventory/items", can("stock.view"));
  const issue = useCounterCommand<{ slug: string }>(session, outlet);
  const [newSupplier, setNewSupplier] = useState(false);
  const [newOrder, setNewOrder] = useState(false);
  const [transition, setTransition] = useState<Transition>();
  const [receiving, setReceiving] = useState<Purchase>();

  function step(order: Purchase, action: string, label: string) {
    issue.reset();
    setTransition({ slug: order.slug, version: order.version, action, label, description: order.supplier + " · " + order.lines.length + " line items" });
  }

  return <div className="grid gap-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Purchase orders</h2>
      <div className="flex flex-wrap gap-2">
        <FeatureGuard session={session} feature="procurement">
        {can("purchase.supplier.manage") && <Button type="button" variant="outline" onClick={() => { issue.reset(); setNewSupplier(true); }}>Add supplier</Button>}
        {can("purchase.create") && <Button type="button" disabled={!suppliers.data?.length || !stock.data?.length} onClick={() => setNewOrder(true)}>Create purchase order</Button>}
        </FeatureGuard>
      </div>
    </div>
    {(purchases.isError || suppliers.isError) && <p role="alert">Could not load purchasing records.</p>}
    {purchases.isPending && <p role="status">Loading purchase orders…</p>}
    {purchases.isSuccess && !purchases.data.length && <p className="rounded-xl border bg-card p-4">No purchase orders for this outlet.</p>}
    {purchases.data?.map((order) => <article key={order.slug} className="grid gap-2 rounded-xl border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div><h3 className="font-semibold">{order.supplier}</h3><p className="break-all text-xs text-muted-foreground">{order.slug}</p></div>
        <Badge variant="outline" className="capitalize">{order.status}</Badge>
      </div>
      {order.note && <p className="text-sm">{order.note}</p>}
      <ul className="grid gap-1 text-sm">{order.lines.map((line) => <li key={line.stockSlug} className="flex justify-between gap-2 border-t pt-1">
        <span>{line.name} · {line.receivedQuantity}/{line.quantity} {line.unit} received</span><span>{money(line.costPaisa * line.quantity)}</span>
      </li>)}</ul>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">Total {money(order.lines.reduce((sum, line) => sum + line.costPaisa * line.quantity, 0))}</p>
        <div className="flex flex-wrap gap-2">
          {order.status === "draft" && can("purchase.approve") && <>
            <Button size="sm" type="button" variant="outline" onClick={() => step(order, "cancel", "Cancel purchase order")}>Cancel</Button>
            <Button size="sm" type="button" onClick={() => step(order, "approve", "Approve purchase order")}>Approve</Button>
          </>}
          {order.status === "approved" && can("purchase.receive") && <Button size="sm" type="button" onClick={() => setReceiving(order)}>Receive stock</Button>}
        </div>
      </div>
    </article>)}
    <section className="grid gap-2 rounded-xl border bg-card p-4">
      <h2 className="text-lg font-semibold">Suppliers</h2>
      {suppliers.isSuccess && !suppliers.data.length && <p className="text-sm text-muted-foreground">No suppliers added yet.</p>}
      <ul className="grid gap-2">{suppliers.data?.map((supplier) => <li key={supplier.slug}><span className="font-medium">{supplier.name}</span>{supplier.contact && <span className="ml-2 text-sm text-muted-foreground">{supplier.contact}</span>}</li>)}</ul>
    </section>
    {newSupplier && <OperationDialog title="Add supplier" description="Save a supplier for purchase orders at this outlet." open pending={issue.isPending}
      error={issue.isError ? errorMessage(issue.error, "Could not add the supplier.") : undefined}
      onOpenChange={(open) => { if (!open) setNewSupplier(false); }}
      submit={(form) => issue.mutate({
        endpoint: "/purchasing/suppliers", body: {
          name: form.get("name"), contact: String(form.get("contact") ?? "").trim() || undefined,
        }
      }, { onSuccess: () => setNewSupplier(false) })}>
      <TextField name="name" label="Supplier name" maxLength={160} />
      <TextField name="contact" label="Contact details" required={false} maxLength={500} />
    </OperationDialog>}
    {receiving && <ReceiveDialog session={session} outlet={outlet} order={receiving} close={() => setReceiving(undefined)} />}
    {newOrder && <PurchaseDialog session={session} outlet={outlet} suppliers={suppliers.data ?? []} stock={stock.data ?? []} close={() => setNewOrder(false)} />}
    {transition && <OperationDialog title={transition.label} description={transition.description} open pending={issue.isPending}
      error={issue.isError ? errorMessage(issue.error, "Could not update the order.") : undefined}
      onOpenChange={(open) => { if (!open) setTransition(undefined); }}
      submit={() => issue.mutate({
        endpoint: "/purchasing/orders/" + transition.slug + "/advance", body: {
          expectedVersion: transition.version, action: transition.action,
        }
      }, { onSuccess: () => setTransition(undefined) })} />}
  </div>;
}

function ReceiveDialog({ session, outlet, order, close }: { session: Session; outlet: string; order: Purchase; close: () => void }) {
  const issue = useCounterCommand<{ slug: string }>(session, outlet);
  const [error, setError] = useState("");
  const outstanding = order.lines.filter((line) => line.receivedQuantity < line.quantity);
  return <OperationDialog title="Receive stock" description="Enter the quantities in this delivery. Leave an item at zero if it did not arrive."
    open pending={issue.isPending} error={error || (issue.isError ? errorMessage(issue.error, "Could not receive the stock.") : undefined)}
    onOpenChange={(open) => { if (!open) close(); }}
    submit={(form) => {
      const lines = outstanding.map((line) => ({ stockSlug: line.stockSlug, quantity: Number(form.get(line.stockSlug)) }))
        .filter((line) => line.quantity > 0);
      if (!lines.length) { setError("Enter at least one received quantity."); return; }
      setError("");
      issue.mutate({
        endpoint: "/purchasing/orders/" + order.slug + "/advance",
        body: { expectedVersion: order.version, action: "receive", lines },
      }, { onSuccess: close });
    }}>
    {outstanding.map((line) => <TextField key={line.stockSlug} type="number" name={line.stockSlug} min={0}
      max={line.quantity - line.receivedQuantity} defaultValue={0}
      label={line.name + " (" + (line.quantity - line.receivedQuantity) + " " + line.unit + " outstanding)"} />)}
  </OperationDialog>;
}

function PurchaseDialog({ session, outlet, suppliers, stock, close }: { session: Session; outlet: string; suppliers: Supplier[]; stock: Item[]; close: () => void }) {
  const [lines, setLines] = useState<string[]>(["first"]);
  const [error, setError] = useState("");
  const purchase = useCounterCommand<{ slug: string }>(session, outlet);
  const options = stock.map(({ slug, name, unit }) => ({ value: slug, label: name + " (" + unit + ")" }));
  return <OperationDialog title="Create purchase order" description="Add each ingredient and the unit cost. The order starts as a draft." open
    pending={purchase.isPending} error={error || (purchase.isError ? errorMessage(purchase.error, "Could not create the purchase order.") : undefined)}
    onOpenChange={(open) => { if (!open) close(); }}
    submit={(form) => {
      const items = lines.map((key) => ({
        stockSlug: String(form.get(key + "-stock")), quantity: Number(form.get(key + "-quantity")), costPaisa: parseCash(String(form.get(key + "-cost") ?? "")),
      }));
      if (items.some(({ costPaisa }) => costPaisa === null) || new Set(items.map(({ stockSlug }) => stockSlug)).size !== items.length) {
        setError("Enter a valid cost and select each ingredient once.");
        return;
      }
      setError("");
      purchase.mutate({
        endpoint: "/purchasing/orders", body: {
          supplierSlug: form.get("supplier"), note: String(form.get("note") ?? "").trim() || undefined, lines: items,
        }
      }, { onSuccess: close });
    }}>
    <ChoiceField name="supplier" label="Supplier" options={suppliers.map(({ slug, name }) => ({ value: slug, label: name }))} />
    {lines.map((key, index) => <fieldset key={key} className="grid gap-2 rounded border p-3">
      <legend className="px-1 text-sm font-medium">Ingredient {index + 1}</legend>
      <ChoiceField name={key + "-stock"} label="Ingredient" options={options} />
      <div className="grid gap-2 sm:grid-cols-2">
        <TextField name={key + "-quantity"} type="number" label="Quantity" min={1} max={2_147_483_647} />
        <TextField name={key + "-cost"} label="Unit cost (NPR)" />
      </div>
      {lines.length > 1 && <Button type="button" size="sm" variant="ghost" className="justify-self-end" onClick={() => setLines((keys) => keys.filter((id) => id !== key))}>Remove ingredient</Button>}
    </fieldset>)}
    <Button type="button" variant="outline" disabled={lines.length >= Math.min(30, stock.length)} onClick={() => setLines((keys) => [...keys, crypto.randomUUID()])}>Add ingredient</Button>
    <TextField name="note" label="Order note" maxLength={500} required={false} />
  </OperationDialog>;
}

export function TransfersPage({ session, outlet }: { session: Session; outlet: string }) {
  const can = (grant: string) => session.permissions.includes(grant);
  const canCreate = can("stock.transfer.create") && session.outletSlugs.length > 1;
  const query = useCounterQuery<Transfer[]>(session, outlet, "/inventory/transfers");
  const mutation = useCounterCommand<{ slug: string }>(session, outlet);
  const [create, setCreate] = useState(false);
  const [transition, setTransition] = useState<Transition>();
  function step(row: Transfer, action: string, label: string) {
    mutation.reset();
    setTransition({
      slug: row.slug, version: row.version, action, label,
      description: `${row.quantity} ${row.source.unit} from ${row.source.outlet} to ${row.destination.outlet}`
    });
  }
  return <div className="grid gap-3">
    {canCreate && <Button className="justify-self-end" onClick={() => setCreate(true)}>Create stock transfer</Button>}
    {query.isError && <p role="alert">Could not load stock transfers.</p>}
    {query.isPending && <p role="status">Loading transfers…</p>}
    {query.isSuccess && !query.data.length && <p className="rounded-xl border bg-card p-4">No transfers for this outlet.</p>}
    {query.data?.map((row) => <article key={row.slug} className="grid gap-2 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{row.source.item} · {row.quantity} {row.source.unit}</h2>
        <Badge variant="outline" className="capitalize">{row.status.replace("_", " ")}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">{row.source.outlet} → {row.destination.outlet} · {row.destination.item}</p>
      <div className="flex flex-wrap gap-2">
        {row.direction === "outgoing" && row.status === "draft" && can("stock.transfer.dispatch") && <Button type="button" size="sm" onClick={() => step(row, "dispatch", "Dispatch stock")}>Dispatch</Button>}
        {row.direction === "outgoing" && row.status === "draft" && can("stock.transfer.create") && <Button type="button" size="sm" variant="outline" onClick={() => step(row, "cancel", "Cancel transfer")}>Cancel</Button>}
        {row.direction === "incoming" && row.status === "in_transit" && can("stock.transfer.receive") && <Button type="button" size="sm" onClick={() => step(row, "receive", "Receive stock")}>Receive</Button>}
      </div>
    </article>)}
    {create && <TransferDialog session={session} outlet={outlet} close={() => setCreate(false)} />}
    {transition && <OperationDialog title={transition.label} description={transition.description} open pending={mutation.isPending}
      error={mutation.isError ? errorMessage(mutation.error, "Could not update the transfer.") : undefined}
      onOpenChange={(open) => { if (!open) setTransition(undefined); }}
      submit={() => mutation.mutate({
        endpoint: "/inventory/transfers/" + transition.slug + "/advance", body: {
          action: transition.action, expectedVersion: transition.version,
        }
      }, { onSuccess: () => setTransition(undefined) })} />}
  </div>;
}

function TransferDialog({ session, outlet, close }: { session: Session; outlet: string; close: () => void }) {
  const accessible = session.outletSlugs.filter((slug) => slug !== outlet);
  const outletQuery = useOutlets(session);
  const locations = outletQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const [destination, setDestination] = useState(accessible[0] ?? "");
  const source = useCounterQuery<Item[]>(session, outlet, "/inventory/items");
  const target = useCounterQuery<Item[]>(session, destination, "/inventory/items", Boolean(destination));
  const mutation = useCounterCommand<{ slug: string }>(session, outlet);
  const choices = (rows: Item[] = []) => rows.map(({ slug, name, unit }) => ({ value: slug, label: name + " (" + unit + ")" }));
  return <OperationDialog title="Create stock transfer" description="Select the same ingredient and unit at both outlets. Stock leaves the source when dispatched and arrives when received."
    open pending={mutation.isPending} disabled={!source.data?.length || !target.data?.length}
    error={mutation.isError ? errorMessage(mutation.error, "Could not save the transfer.") : undefined}
    onOpenChange={(open) => { if (!open) close(); }}
    submit={(form) => mutation.mutate({
      endpoint: "/inventory/transfers", body: {
        sourceSlug: form.get("source"), destinationSlug: form.get("target"), quantity: Number(form.get("quantity")),
      }
    }, { onSuccess: close })}>
    <ChoiceField name="source" label="Source ingredient" options={choices(source.data)} />
    <label className="grid gap-1 text-sm font-medium">Destination outlet
      <NativeSelect value={destination} onChange={(event) => setDestination(event.target.value)} className="w-full max-w-full">
        {accessible.map((slug) => <NativeSelectOption key={slug} value={slug}>{locations.find((item) => item.slug === slug)?.name ?? slug}</NativeSelectOption>)}
      </NativeSelect>
    </label>
    <ChoiceField name="target" label="Destination ingredient" options={choices(target.data)} />
    {target.isSuccess && !target.data.length && <p className="text-sm text-muted-foreground">Add a matching ingredient to the destination inventory first.</p>}
    <TextField name="quantity" type="number" label="Quantity" min={1} max={2_147_483_647} />
  </OperationDialog>;
}
