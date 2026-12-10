import { useState } from "react";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Session } from "@/features/auth/types/session.types";
import { useCounterCommand,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { type SaleItem } from "@/features/pos/types/sale.types";
import { errorMessage } from "@/lib/api";
import { OperationDialog,TextField } from "@/components/dialogs/operation-dialog";

export type HeldOrder = { slug: string; name: string; items: SaleItem[]; createdAt: string };

export function HeldOrders({ session, outlet, items, disabled, active, saved, restore, clear }: {
  session: Session; outlet: string; items: SaleItem[]; disabled: boolean; active: HeldOrder | null;
  saved: () => void; restore: (order: HeldOrder) => string | undefined; clear: () => void;
}) {
  const [dialog, setDialog] = useState<"save" | "list" | "discard" | null>(null);
  const [discarding, setDiscarding] = useState<HeldOrder>();
  const [error, setError] = useState("");
  const mutation = useCounterCommand<{ slug: string }>(session, outlet);
  const orders = useCounterQuery<HeldOrder[]>(session, outlet, "/counter/holds", dialog === "list");

  function open(kind: typeof dialog) {
    setError("");
    mutation.reset();
    setDialog(kind);
  }

  return <div className="grid gap-2">
    {active ? <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span>Held order: {active.name}</span><Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={clear}>Return to holds</Button>
    </div> : <div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" variant="outline" disabled={disabled || !items.length} onClick={() => open("save")}><Bookmark data-icon="inline-start" /> Hold order</Button>
      <Button type="button" size="sm" variant="ghost" disabled={disabled || !!items.length} onClick={() => open("list")}>Held orders</Button>
    </div>}
    {dialog && <OperationDialog title={dialog === "save" ? "Hold order" : dialog === "list" ? "Held orders" : "Discard held order"}
      description={dialog === "save" ? "Save this cart for later in this outlet." :
        dialog === "list" ? "Recall a saved cart at current menu prices." : `Discard the saved cart for ${discarding?.name}?`}
      open pending={mutation.isPending} disabled={dialog === "list"}
      error={error || (mutation.isError ? errorMessage(mutation.error, "Could not update the held order.") : undefined)}
      onOpenChange={(next) => { if (!next) open(null); }}
      submit={(data) => {
        if (dialog === "save") mutation.mutate({ endpoint: "/counter/holds", body: { name: data.get("name"), items } }, {
          onSuccess: () => { saved(); open(null); },
        });
        if (dialog === "discard" && discarding) mutation.mutate({ endpoint: "/counter/holds/" + discarding.slug + "/discard", body: {} },
          { onSuccess: () => open("list") });
      }}>
      {dialog === "save" && <TextField name="name" label="Order label" maxLength={160} />}
      {dialog === "list" && <>
        {orders.isPending && <p role="status">Loading held orders…</p>}
        {orders.isError && <p role="alert">Could not load held orders.</p>}
        {orders.isSuccess && !orders.data.length && <p className="text-sm text-muted-foreground">No held orders.</p>}
        <ul className="grid gap-2">{orders.data?.map((order) => <li key={order.slug} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
          <div><p>{order.name}</p><p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString()}</p></div>
          <div className="flex gap-1"><Button type="button" size="sm" variant="outline" onClick={() => {
            const message = restore(order);
            if (message) setError(message);
            else open(null);
          }}>Recall</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => { setDiscarding(order); open("discard"); }}>Discard</Button></div>
        </li>)}</ul>
      </>}
    </OperationDialog>}
  </div>;
}
