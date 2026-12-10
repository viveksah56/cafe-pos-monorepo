import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { StatusBadge } from "@/components/common/status-badge";
import { SurfacePanel, SurfacePanelBody } from "@/components/common/surface-panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Session } from "@/features/auth/types/session.types";
import { canSell } from "@/features/pos/utils/counter-access";
import { money } from "@/lib/money";
import { useCounterCommand, useCounterQuery } from "@/features/pos/hooks/use-counter";
import { errorMessage } from "@/lib/api";
import { OperationDialog } from "@/components/dialogs/operation-dialog";

type ScheduledOrder = {
  slug: string;
  orderSlug: string | null;
  orderNumber: string | null;
  channel: "takeaway" | "delivery";
  status: "scheduled" | "dispatched" | "cancelled" | "completed";
  scheduledAt: string;
  version: number;
  customerName: string;
  contact: string;
  address: string | null;
  expectedTotalPaisa: number;
  itemCount: number;
  readyForCompletion: boolean;
};

const choices = {
  dispatch: { title: "Send to preparation", permission: "order.send", detail: "Release this order to preparation and apply the stock movements." },
  cancel: { title: "Cancel booking", permission: "order.void", detail: "Cancel this scheduled booking." },
  complete: { title: "Complete fulfillment", permission: "order.fulfill", detail: "Confirm the customer collected this order or the delivery was completed." },
} as const;

const statusToneMap = {
  scheduled: "info",
  dispatched: "warning",
  completed: "success",
  cancelled: "neutral",
} as const;

const formatTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function FulfillmentPage({ session, outlet }: { session: Session; outlet: string }) {
  const [history, setHistory] = useState(false);
  const [selected, setSelected] = useState<{ order: ScheduledOrder; action: keyof typeof choices }>();
  const records = useCounterQuery<ScheduledOrder[]>(
    session,
    outlet,
    "/fulfillment/scheduled" + (history ? "?history=true" : ""),
    true,
    10_000,
  );
  const mutation = useCounterCommand<{ slug: string }>(session, outlet);
  const choice = selected && choices[selected.action];
  const root = "/outlets/" + outlet;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant={history ? "outline" : "default"} aria-pressed={!history} onClick={() => setHistory(false)}>
            Active bookings
          </Button>
          <Button type="button" size="sm" variant={history ? "default" : "outline"} aria-pressed={history} onClick={() => setHistory(true)}>
            Recent history
          </Button>
        </div>
        {canSell(session) && (
          <Link className={buttonVariants({ variant: "outline", size: "sm" })} to={root + "/pos"}>
            <CalendarClock className="size-4" aria-hidden="true" />
            <span>Book from counter</span>
          </Link>
        )}
      </div>

      {records.isPending && (
        <div className="grid gap-3 md:grid-cols-2" role="status" aria-label="Loading scheduled orders">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
      )}

      {records.isError && (
        <ErrorState
          title="Could not load scheduled orders"
          message={errorMessage(records.error, "Could not load scheduled orders.")}
          onRetry={() => void records.refetch()}
        />
      )}

      {records.isSuccess && !records.data.length && (
        <SurfacePanel>
          <EmptyState
            icon={<CalendarClock />}
            title={`No ${history ? "recent" : "active"} scheduled orders`}
            description={history ? "Completed or cancelled bookings will appear here." : "New scheduled pickup or delivery bookings will appear here."}
          />
        </SurfacePanel>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {records.data?.map((order) => (
          <SurfacePanel key={order.slug}>
            <SurfacePanelBody className="flex h-full flex-col gap-3.5">
              <header className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words font-display text-lg font-semibold text-foreground">
                    {order.customerName}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {order.channel === "delivery" ? "Delivery" : "Pickup"} · {formatTime.format(new Date(order.scheduledAt))}
                  </p>
                </div>
                <StatusBadge tone={statusToneMap[order.status]} dot className="capitalize">
                  {order.status}
                </StatusBadge>
              </header>
              <dl className="grid gap-1.5 rounded-xl border border-border/60 bg-muted/30 p-3 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted-foreground">Contact</dt>
                  <dd className="break-all font-medium">{order.contact}</dd>
                </div>
                {order.address && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="text-muted-foreground">Address</dt>
                    <dd className="break-words font-medium">{order.address}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-2 border-t border-border/60 pt-1.5">
                  <dt className="text-muted-foreground">
                    {order.orderNumber ? "Order " + order.orderNumber : order.itemCount + " menu lines"}
                  </dt>
                  <dd className="font-mono font-semibold tabular-nums">{money(order.expectedTotalPaisa)}</dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-2">
                {order.orderSlug && session.permissions.includes("bill.view") && (
                  <Link className={buttonVariants({ variant: "outline", size: "sm" })} to={root + "/billing?orderSlug=" + order.orderSlug}>
                    Open billing
                  </Link>
                )}
                {(Object.entries(choices) as [keyof typeof choices, (typeof choices)[keyof typeof choices]][])
                  .filter(
                    ([action, item]) =>
                      session.permissions.includes(item.permission) &&
                      (action === "complete" ? order.readyForCompletion && order.status === "dispatched" : order.status === "scheduled"),
                  )
                  .map(([action, item]) => (
                    <Button
                      key={action}
                      type="button"
                      size="sm"
                      variant={action === "cancel" ? "outline" : "default"}
                      onClick={() => {
                        mutation.reset();
                        setSelected({ order, action });
                      }}
                    >
                      {item.title}
                    </Button>
                  ))}
              </div>
            </SurfacePanelBody>
          </SurfacePanel>
        ))}
      </div>

      {selected && choice && (
        <OperationDialog
          title={choice.title}
          description={choice.detail}
          open
          pending={mutation.isPending}
          error={mutation.isError ? errorMessage(mutation.error, "Could not update this booking.") : undefined}
          onOpenChange={(open) => {
            if (!open) setSelected(undefined);
          }}
          submit={() =>
            mutation.mutate(
              {
                endpoint: "/fulfillment/scheduled/" + selected.order.slug + "/advance",
                body: { action: selected.action, expectedVersion: selected.order.version },
              },
              { onSuccess: () => setSelected(undefined) },
            )
          }
        />
      )}
    </div>
  );
}
