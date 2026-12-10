import { useState } from "react";
import { CheckCircle2, Coffee, CookingPot, Flame, LayoutGrid, List, Play, Printer, Timer } from "lucide-react";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge, type StatusTone } from "@/components/data-display/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { errorMessage } from "@/lib/api";
import type { Session } from "@/features/auth/types/session.types";
import { useCounterCommand, useCounterQuery } from "@/features/pos/hooks/use-counter";
import { type Station, type Ticket } from "@/features/kitchen/types/prep.types";

const lanes: ReadonlyArray<{
  status: Ticket["status"];
  label: string;
  tone: StatusTone;
  action: "start" | "mark_ready" | "handoff";
  button: string;
}> = [
  { status: "queued", label: "New", tone: "warning", action: "start", button: "Start prep" },
  { status: "preparing", label: "Preparing", tone: "info", action: "mark_ready", button: "Mark ready" },
  { status: "ready", label: "Ready", tone: "success", action: "handoff", button: "Hand off" },
];

export function PrepPage({ session, outlet }: { session: Session; outlet: string }) {
  const [selection, setSelection] = useState("");
  const stations = useCounterQuery<Station[]>(session, outlet, "/prep/stations");
  const station = stations.data?.find((item) => item.slug === selection) ?? stations.data?.[0];
  const canAdvance = session.permissions.includes("ticket.advance");
  const canHandoff = session.permissions.includes("order.fulfill");

  return (
    <div className="grid min-w-0 gap-5">
      {stations.isPending && <p role="status" className="text-sm text-muted-foreground">Loading preparation stations…</p>}
      {stations.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">{errorMessage(stations.error, "Could not load stations.")}</p>
          <Button type="button" variant="outline" onClick={() => void stations.refetch()}>
            Retry
          </Button>
        </div>
      )}
      {stations.isSuccess && !station && (
        <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
          No preparation stations are assigned to this account for this outlet.
        </p>
      )}
      {station && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" aria-label="Preparation stations">
              {stations.data?.map((item) => {
                const Icon = item.kind === "bar" ? Coffee : CookingPot;
                return (
                  <Button
                    key={item.slug}
                    type="button"
                    variant={item.slug === station.slug ? "default" : "outline"}
                    aria-pressed={item.slug === station.slug}
                    onClick={() => setSelection(item.slug)}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {item.name}
                  </Button>
                );
              })}
            </div>
          </div>
          <StationBoard
            key={station.slug}
            session={session}
            outlet={outlet}
            station={station}
            canAdvance={canAdvance}
            canHandoff={canHandoff}
          />
        </>
      )}
    </div>
  );
}

function StationBoard({
  session,
  outlet,
  station,
  canAdvance,
  canHandoff,
}: {
  session: Session;
  outlet: string;
  station: Station;
  canAdvance: boolean;
  canHandoff: boolean;
}) {
  const query = useCounterQuery<Ticket[]>(session, outlet, "/prep/stations/" + station.slug + "/tickets", true, 3_000);
  const mutation = useCounterCommand<Ticket>(session, outlet);
  const [printTicket, setPrintTicket] = useState<Ticket>();
  const [viewMode, setViewMode] = useState<"card" | "list">("card");

  if (query.isPending) return <p role="status" className="text-sm text-muted-foreground">Loading tickets…</p>;
  const tickets = query.data ?? [];
  const grouped = lanes.map((lane) => ({
    ...lane,
    tickets: tickets.filter((ticket) => ticket.status === lane.status),
  }));

  return (
    <section aria-label={station.name} className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">{station.name}</h2>
        <div className="flex items-center gap-3">
          <p role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Timer className="size-4" aria-hidden="true" />
            {query.isError ? "Connection interrupted" : `${tickets.length} active ${tickets.length === 1 ? "ticket" : "tickets"}`}
          </p>
          <div className="inline-flex items-center rounded-lg border border-input bg-card p-0.5" role="group" aria-label="Prep layout">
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
              <TooltipContent>Card board</TooltipContent>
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
      </div>

      {query.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-destructive">Could not refresh the queue.</p>
          <Button variant="outline" type="button" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </div>
      )}
      {mutation.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(mutation.error, "Could not update the ticket.")}
        </p>
      )}

      {query.isSuccess && (
        <div className="grid grid-cols-3 gap-3">
          {grouped.map((lane) => (
            <KpiCard key={lane.status} label={lane.label} value={lane.tickets.length} />
          ))}
        </div>
      )}

      {viewMode === "card" ? (
        <div className="grid min-w-0 gap-4 lg:grid-cols-3">
          {grouped.map((lane) => {
            const active = lane.tickets;
            return (
              <section
                key={lane.status}
                aria-label={lane.label}
                className="kitchen-lane"
                data-status={lane.status}
              >
                <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2.5">
                  <StatusBadge tone={lane.tone} label={lane.label} />
                  <Badge variant="secondary" className="font-mono text-xs">
                    {active.length}
                  </Badge>
                </div>

                {active.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border/60 px-3 py-6 text-center text-xs text-muted-foreground">
                    No tickets in {lane.label.toLowerCase()}
                  </div>
                ) : (
                  <div className="grid max-h-[60dvh] gap-2.5 overflow-y-auto pr-0.5">
                    {active.map((ticket) => (
                      <article
                        key={ticket.slug}
                        className="grid gap-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold">Order {ticket.orderNumber}</span>
                          <time dateTime={ticket.createdAt} className="font-mono text-xs text-muted-foreground">
                            {new Date(ticket.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </time>
                        </div>

                        <ul className="grid gap-1.5 border-y border-border/40 py-2 text-sm">
                          {ticket.items.map((item) => (
                            <li key={item.slug} className="grid gap-0.5">
                              <p className="font-medium">
                                {item.quantity} × {item.name}
                              </p>
                              {[item.variant, ...item.modifierNames].filter(Boolean).length > 0 && (
                                <p className="text-xs text-muted-foreground">
                                  {[item.variant, ...item.modifierNames].filter(Boolean).join(", ")}
                                </p>
                              )}
                              {item.notes && (
                                <p className="mt-0.5 rounded-md bg-accent px-2 py-1 text-xs break-words text-accent-foreground">
                                  {item.notes}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>

                        <div className="flex items-center gap-2">
                          {canAdvance && (lane.action !== "handoff" || canHandoff) && (
                            <Button
                              type="button"
                              size="sm"
                              className="flex-1"
                              disabled={mutation.isPending || query.isError}
                              onClick={() =>
                                mutation.mutate(
                                  {
                                    endpoint: "/prep/tickets/" + ticket.slug + "/advance",
                                    body: { expectedVersion: ticket.version, action: lane.action },
                                  },
                                  { onError: () => void query.refetch() }
                                )
                              }
                            >
                              {lane.action === "start" ? (
                                <Play className="size-3.5" aria-hidden="true" />
                              ) : lane.action === "mark_ready" ? (
                                <Flame className="size-3.5" aria-hidden="true" />
                              ) : (
                                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                              )}
                              {lane.button}
                            </Button>
                          )}
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  type="button"
                                  size="icon-sm"
                                  variant="outline"
                                  aria-label={`Print prep slip for Order ${ticket.orderNumber}`}
                                  onClick={() => setPrintTicket(ticket)}
                                >
                                  <Printer className="size-4" aria-hidden="true" />
                                </Button>
                              }
                            />
                            <TooltipContent>Print prep slip</TooltipContent>
                          </Tooltip>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="divide-y overflow-hidden rounded-xl border border-border/80 bg-card">
          {tickets.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No active tickets at this station.</p>
          ) : (
            grouped.flatMap((lane) =>
              lane.tickets.map((ticket) => (
                <article
                  key={ticket.slug}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-semibold">Order {ticket.orderNumber}</span>
                      <StatusBadge tone={lane.tone} label={lane.label} />
                      <time dateTime={ticket.createdAt} className="font-mono text-xs text-muted-foreground">
                        {new Date(ticket.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </time>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {ticket.items
                        .map((item) => {
                          const mods = [item.variant, ...item.modifierNames].filter(Boolean).join(", ");
                          return `${item.quantity} × ${item.name}${mods ? ` (${mods})` : ""}`;
                        })
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {canAdvance && (lane.action !== "handoff" || canHandoff) && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={mutation.isPending || query.isError}
                        onClick={() =>
                          mutation.mutate(
                            {
                              endpoint: "/prep/tickets/" + ticket.slug + "/advance",
                              body: { expectedVersion: ticket.version, action: lane.action },
                            },
                            { onError: () => void query.refetch() }
                          )
                        }
                      >
                        {lane.action === "start" ? (
                          <Play className="size-3.5" aria-hidden="true" />
                        ) : lane.action === "mark_ready" ? (
                          <Flame className="size-3.5" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        )}
                        {lane.button}
                      </Button>
                    )}
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            aria-label={`Print prep slip for Order ${ticket.orderNumber}`}
                            onClick={() => setPrintTicket(ticket)}
                          >
                            <Printer className="size-4" aria-hidden="true" />
                          </Button>
                        }
                      />
                      <TooltipContent>Print prep slip</TooltipContent>
                    </Tooltip>
                  </div>
                </article>
              ))
            )
          )}
        </div>
      )}

      <Dialog open={Boolean(printTicket)} onOpenChange={(open) => { if (!open) setPrintTicket(undefined); }}>
        {printTicket && (
          <DialogContent data-counter-receipt>
            <DialogHeader>
              <DialogTitle>{station.kind === "bar" ? "Bar order ticket" : "Kitchen order ticket"}</DialogTitle>
              <DialogDescription>
                {station.name} · Order {printTicket.orderNumber}
              </DialogDescription>
            </DialogHeader>
            <ul className="grid gap-2">
              {printTicket.items.map((item) => (
                <li key={item.slug} className="border-b pb-2">
                  <p className="font-medium">
                    {item.quantity} × {item.name}
                  </p>
                  {[item.variant, ...item.modifierNames, item.notes].filter(Boolean).map((value, index) => (
                    <p key={index} className="text-sm text-muted-foreground">
                      {value}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
            <DialogFooter>
              <Button type="button" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" />
                Print prep slip
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
