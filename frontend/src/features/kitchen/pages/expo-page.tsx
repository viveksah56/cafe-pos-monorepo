import { useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge } from "@/components/data-display/status-badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Session } from "@/features/auth/types/session.types";
import { useCounterCommand, useCounterQuery } from "@/features/pos/hooks/use-counter";
import { errorMessage } from "@/lib/api";
import { OperationDialog } from "@/components/dialogs/operation-dialog";

type ExpoOrder = {
  slug: string;
  number: string;
  channel: string;
  tableName: string | null;
  ready: boolean;
  restricted: boolean;
  createdAt: string;
  items: { slug: string; name: string; quantity: number }[];
  tickets: { slug: string; state: string; version: number; station: string }[];
};

export function ExpoPage({ session, outlet }: { session: Session; outlet: string }) {
  const orders = useCounterQuery<ExpoOrder[]>(session, outlet, "/prep/expo", true, 3_000);
  const mutation = useCounterCommand<{ slug: string }>(session, outlet);
  const [handoff, setHandoff] = useState<ExpoOrder>();
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  const canAdvance = session.permissions.includes("ticket.advance");
  const queue = orders.data ?? [];
  const ready = queue.filter((order) => order.ready).length;

  return (
    <div className="grid min-w-0 gap-4">
      {orders.isSuccess && (
        <div className="grid grid-cols-3 gap-3">
          <KpiCard label="At handoff" value={queue.length} />
          <KpiCard label="Ready to release" value={ready} />
          <KpiCard label="Still preparing" value={queue.length - ready} />
        </div>
      )}

      {orders.isSuccess && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">
            {queue.length} {queue.length === 1 ? "order" : "orders"} in handoff queue
          </span>
          <div className="inline-flex items-center rounded-lg border border-input bg-card p-0.5" role="group" aria-label="Handoff layout">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant={viewMode === "card" ? "default" : "ghost"}
                    aria-label="Card view"
                    aria-pressed={viewMode === "card"}
                    onClick={() => setViewMode("card")}
                  >
                    <LayoutGrid className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>Card view</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant={viewMode === "list" ? "default" : "ghost"}
                    aria-label="List view"
                    aria-pressed={viewMode === "list"}
                    onClick={() => setViewMode("list")}
                  >
                    <List className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>List view</TooltipContent>
            </Tooltip>
          </div>
        </div>
      )}

      {orders.isPending && <p role="status" className="text-sm text-muted-foreground">Loading orders…</p>}
      {orders.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(orders.error, "Could not refresh the handoff queue.")}</p>}
      {orders.isSuccess && !orders.data.length && (
        <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">No orders awaiting handoff.</p>
      )}

      {viewMode === "card" ? (
        <div className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-3">
          {queue.map((order) => (
            <article key={order.slug} className="grid content-start gap-3 rounded-xl border bg-card p-4">
              <header className="flex items-center justify-between gap-2">
                <h2 className="font-mono text-lg font-semibold">Order {order.number}</h2>
                <StatusBadge tone={order.ready ? "success" : "warning"} label={order.ready ? "Ready" : "In progress"} />
              </header>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{order.tableName ?? ({ counter: "Counter order", takeaway: "Takeaway", delivery: "Delivery" }[order.channel] ?? order.channel)}</span>
                <time dateTime={order.createdAt}>
                  Opened {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </time>
              </div>
              <ul className="grid gap-1 rounded-lg bg-muted/50 p-2.5" aria-label="Order items">
                {order.items.map((item) => (
                  <li key={item.slug} className="text-sm">
                    {item.quantity} × {item.name}
                  </li>
                ))}
              </ul>
              <ul className="grid gap-1">
                {order.tickets.map((ticket) => (
                  <li key={ticket.slug} className="flex justify-between gap-2 border-t pt-1.5 text-xs">
                    <span className="font-medium">{ticket.station}</span>
                    <span className="capitalize text-muted-foreground">{ticket.state.replace("_", " ")}</span>
                  </li>
                ))}
              </ul>
              {order.restricted && (
                <p className="text-xs text-muted-foreground">This order includes tickets outside your station access.</p>
              )}
              {order.ready && canAdvance && (
                <Button type="button" className="justify-self-start" onClick={() => { mutation.reset(); setHandoff(order); }}>
                  Hand over order
                </Button>
              )}
            </article>
          ))}
        </div>
      ) : (
        queue.length > 0 && (
          <div className="divide-y overflow-hidden rounded-xl border bg-card">
            {queue.map((order) => (
              <article key={order.slug} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-mono text-sm font-semibold">Order {order.number}</h2>
                    <StatusBadge tone={order.ready ? "success" : "warning"} label={order.ready ? "Ready" : "In progress"} />
                    <span className="text-xs text-muted-foreground">
                      {order.tableName ?? ({ counter: "Counter order", takeaway: "Takeaway", delivery: "Delivery" }[order.channel] ?? order.channel)}
                    </span>
                    <time dateTime={order.createdAt} className="font-mono text-xs text-muted-foreground">
                      · {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </time>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {order.items.map((item) => `${item.quantity} × ${item.name}`).join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {order.tickets.map((ticket) => (
                    <span key={ticket.slug} className="rounded-md border px-2 py-1 text-[11px] text-muted-foreground">
                      {ticket.station}: <span className="capitalize text-foreground">{ticket.state.replace("_", " ")}</span>
                    </span>
                  ))}
                  {order.ready && canAdvance && (
                    <Button type="button" size="sm" onClick={() => { mutation.reset(); setHandoff(order); }}>
                      Hand over order
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {handoff && (
        <OperationDialog
          title="Hand over order"
          description={`Confirm all ready items for order ${handoff.number} were handed over.`}
          open
          pending={mutation.isPending}
          error={mutation.isError ? errorMessage(mutation.error, "Could not complete handoff.") : undefined}
          onOpenChange={(open) => { if (!open) setHandoff(undefined); }}
          submit={() =>
            mutation.mutate(
              {
                endpoint: "/prep/expo/" + handoff.slug + "/handoff",
                body: { tickets: handoff.tickets.filter(({ state }) => state === "ready").map(({ slug, version }) => ({ slug, version })) },
              },
              { onSuccess: () => setHandoff(undefined) }
            )
          }
        />
      )}
    </div>
  );
}
