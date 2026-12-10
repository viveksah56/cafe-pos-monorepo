import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bike,
  CheckCircle2,
  MapPin,
  PackageCheck,
  Phone,
  Plus,
  Truck,
  UserPlus,
  XCircle,
} from "lucide-react";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge, type StatusTone } from "@/components/data-display/status-badge";
import { OperationDialog, TextField } from "@/components/dialogs/operation-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { errorMessage } from "@/lib/api";
import { deliveryService, type Delivery } from "@/features/delivery/api/delivery.api";
import type { Session } from "@/features/auth/types/session.types";
import { money } from "@/lib/money";

const DELIVERY_STATUS_TONE: Record<string, StatusTone> = {
  REQUESTED: "warning",
  ASSIGNED: "info",
  ACCEPTED: "info",
  PICKED_UP: "info",
  OUT_FOR_DELIVERY: "warning",
  DELIVERED: "success",
  CANCELLED: "neutral",
  FAILED: "danger",
  RETURNED: "neutral",
};

const NEXT_PRIMARY_ACTION: Record<string, { status: string; label: string }> = {
  ASSIGNED: { status: "ACCEPTED", label: "Accept" },
  ACCEPTED: { status: "PICKED_UP", label: "Picked up" },
  PICKED_UP: { status: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  OUT_FOR_DELIVERY: { status: "DELIVERED", label: "Mark delivered" },
};

const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "REQUESTED", label: "Requested" },
  { key: "ASSIGNED", label: "Assigned" },
  { key: "OUT_FOR_DELIVERY", label: "In transit" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

export function DeliveryPage({ session, outlet }: { session: Session; outlet: string }) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedCouriers, setSelectedCouriers] = useState<Record<string, string>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [courierOpen, setCourierOpen] = useState(false);
  const [vehicleType, setVehicleType] = useState("scooter");
  const [deliverTarget, setDeliverTarget] = useState<Delivery | null>(null);
  const [codRemittedCheck, setCodRemittedCheck] = useState(true);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const couriers = useQuery({
    queryKey: ["couriers", session.businessSlug, outlet],
    queryFn: ({ signal }) => deliveryService.listCouriers(outlet, signal),
  });

  const deliveries = useQuery({
    queryKey: ["deliveries", session.businessSlug, outlet],
    queryFn: ({ signal }) => deliveryService.listDeliveries(outlet, signal),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["couriers", session.businessSlug, outlet] });
    void queryClient.invalidateQueries({ queryKey: ["deliveries", session.businessSlug, outlet] });
  };

  const addCourier = useMutation({
    mutationFn: (input: { name: string; phone: string; vehicleType: string }) =>
      deliveryService.createCourier(outlet, input),
    onSuccess: () => {
      setCourierOpen(false);
      setVehicleType("scooter");
      setNotice({ kind: "success", text: "Courier registered and ready for dispatch." });
      invalidateAll();
    },
    onError: (err) => setNotice({ kind: "error", text: errorMessage(err, "Could not register courier.") }),
  });

  const createDelivery = useMutation({
    mutationFn: (body: {
      orderSlug: string;
      deliveryAddress: string;
      instructions?: string;
      deliveryFeePaisa?: number;
      codCollectiblePaisa?: number;
    }) => deliveryService.createDelivery(outlet, body),
    onSuccess: () => {
      setCreateOpen(false);
      setNotice({ kind: "success", text: "Delivery request created." });
      invalidateAll();
    },
    onError: (err) => setNotice({ kind: "error", text: errorMessage(err, "Could not create delivery.") }),
  });

  const assign = useMutation({
    mutationFn: ({ deliverySlug, courierSlug }: { deliverySlug: string; courierSlug: string }) =>
      deliveryService.assignCourier(outlet, deliverySlug, courierSlug),
    onSuccess: () => {
      setNotice({ kind: "success", text: "Courier assigned to delivery." });
      invalidateAll();
    },
    onError: (err) => setNotice({ kind: "error", text: errorMessage(err, "Could not assign courier.") }),
  });

  const transition = useMutation({
    mutationFn: ({
      deliverySlug,
      status,
      proofNote,
      codCollectedPaisa,
      codRemitted,
    }: {
      deliverySlug: string;
      status: string;
      proofNote?: string;
      codCollectedPaisa?: number;
      codRemitted?: boolean;
    }) =>
      deliveryService.transitionDeliveryStatus(outlet, deliverySlug, {
        status,
        ...(proofNote ? { proofNote } : {}),
        ...(codCollectedPaisa !== undefined ? { codCollectedPaisa } : {}),
        ...(codRemitted !== undefined ? { codRemitted } : {}),
      }),
    onSuccess: (_, vars) => {
      setDeliverTarget(null);
      setNotice({ kind: "success", text: `Delivery marked ${vars.status.toLowerCase().replaceAll("_", " ")}.` });
      invalidateAll();
    },
    onError: (err) => setNotice({ kind: "error", text: errorMessage(err, "Could not update delivery status.") }),
  });

  const courierList = couriers.data ?? [];
  const deliveryList = deliveries.data ?? [];
  const availableCouriers = courierList.filter((c) => c.available).length;
  const activeDeliveries = deliveryList.filter(
    (d) => !["DELIVERED", "CANCELLED", "RETURNED"].includes(d.status)
  ).length;
  const codPendingPaisa = deliveryList
    .filter((d) => !d.codRemitted && d.codCollectiblePaisa > 0)
    .reduce((sum, d) => sum + d.codCollectiblePaisa, 0);

  const filteredDeliveries = useMemo(() => {
    if (statusFilter === "all") return deliveryList;
    return deliveryList.filter((d) => d.status.toUpperCase() === statusFilter);
  }, [deliveryList, statusFilter]);

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard label="Registered couriers" value={courierList.length} />
        <KpiCard label="Available now" value={availableCouriers} />
        <KpiCard label="Active deliveries" value={activeDeliveries} />
        <KpiCard label="COD pending remittance" value={money(codPendingPaisa)} />
      </div>

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={
            notice.kind === "error"
              ? "rounded-lg border border-status-error-border bg-status-error-bg px-3.5 py-2.5 text-sm text-status-error-fg"
              : "rounded-lg border border-status-success-border bg-status-success-bg px-3.5 py-2.5 text-sm text-status-success-fg"
          }
        >
          {notice.text}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-12">
        <Card className="md:col-span-8">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2 font-display text-base">
                <PackageCheck className="size-4 text-primary" aria-hidden="true" />
                Dispatch queue
              </CardTitle>
              <CardDescription>Assign riders, advance delivery status, and settle COD.</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setCourierOpen(true)}>
                <UserPlus className="size-4" aria-hidden="true" />
                Add courier
              </Button>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                New delivery
              </Button>
            </div>
          </CardHeader>

          <CardContent className="grid gap-4 pt-4">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter deliveries">
              {FILTER_TABS.map((tab) => (
                <Button
                  key={tab.key}
                  type="button"
                  size="sm"
                  variant={statusFilter === tab.key ? "default" : "outline"}
                  onClick={() => setStatusFilter(tab.key)}
                >
                  {tab.label}
                </Button>
              ))}
            </div>

            {filteredDeliveries.map((d) => {
              const assignedCourier = courierList.find((c) => c.slug === d.courierSlug);
              const chosenCourierSlug = selectedCouriers[d.slug] ?? courierList[0]?.slug ?? "";
              const nextPrimary = NEXT_PRIMARY_ACTION[d.status];
              const canAssign = (d.status === "REQUESTED" || d.status === "FAILED") && courierList.length > 0;
              const canCancel = ["REQUESTED", "ASSIGNED", "ACCEPTED"].includes(d.status);

              return (
                <div
                  key={d.slug}
                  className="grid gap-3 rounded-xl border border-border/70 bg-background/60 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
                        <p className="truncate font-medium">{d.deliveryAddress}</p>
                        <StatusBadge
                          tone={DELIVERY_STATUS_TONE[d.status] ?? "neutral"}
                          label={d.status.replaceAll("_", " ")}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-mono">Order {d.orderSlug}</span>
                        <span>·</span>
                        <span>COD {money(d.codCollectiblePaisa)}</span>
                        <Badge variant={d.codRemitted ? "secondary" : "outline"} className="text-[11px]">
                          {d.codRemitted ? "Remitted" : "Pending remittance"}
                        </Badge>
                        {assignedCourier && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-foreground">
                              <Truck className="size-3" aria-hidden="true" />
                              {assignedCourier.name}
                            </span>
                          </>
                        )}
                      </div>
                      {d.proofNote && <p className="text-xs text-muted-foreground">Proof: {d.proofNote}</p>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border/40 pt-3">
                    {canAssign && (
                      <>
                        <NativeSelect
                          size="sm"
                          aria-label={`Select courier for ${d.orderSlug}`}
                          value={chosenCourierSlug}
                          onChange={(e) =>
                            setSelectedCouriers((prev) => ({ ...prev, [d.slug]: e.target.value }))
                          }
                          className="w-44"
                        >
                          {courierList.map((c) => (
                            <NativeSelectOption key={c.slug} value={c.slug}>
                              {c.name} ({c.vehicleType})
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                        <Button
                          type="button"
                          size="sm"
                          disabled={assign.isPending || !chosenCourierSlug}
                          onClick={() => assign.mutate({ deliverySlug: d.slug, courierSlug: chosenCourierSlug })}
                        >
                          Assign rider
                        </Button>
                      </>
                    )}

                    {nextPrimary && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={transition.isPending}
                        onClick={() => {
                          if (nextPrimary.status === "DELIVERED") {
                            setCodRemittedCheck(d.codCollectiblePaisa > 0);
                            setDeliverTarget(d);
                          } else {
                            transition.mutate({ deliverySlug: d.slug, status: nextPrimary.status });
                          }
                        }}
                      >
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        {nextPrimary.label}
                      </Button>
                    )}

                    {canCancel && (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              aria-label="Cancel delivery"
                              disabled={transition.isPending}
                              onClick={() => transition.mutate({ deliverySlug: d.slug, status: "CANCELLED" })}
                            >
                              <XCircle className="size-4" aria-hidden="true" />
                            </Button>
                          }
                        />
                        <TooltipContent>Cancel delivery</TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </div>
              );
            })}

            {!deliveries.isPending && filteredDeliveries.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/15 px-4 py-12 text-center">
                <Truck className="size-8 text-muted-foreground/60" aria-hidden="true" />
                <p className="text-sm font-medium text-foreground">No deliveries in this view</p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Create a dispatch request with “New delivery” or place a delivery order from the counter.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/50 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2 font-display text-base">
                <Bike className="size-4 text-primary" aria-hidden="true" />
                Courier roster
              </CardTitle>
              <CardDescription>{availableCouriers} ready for dispatch</CardDescription>
            </div>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label="Add courier"
                    onClick={() => setCourierOpen(true)}
                  >
                    <UserPlus className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>Register courier</TooltipContent>
            </Tooltip>
          </CardHeader>
          <CardContent className="grid gap-2.5 pt-4">
            {courierList.map((c) => (
              <div
                key={c.slug}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/60 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/12 text-xs font-semibold text-primary">
                    {c.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{c.name}</p>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="capitalize">{c.vehicleType}</span>
                      <span>·</span>
                      <Phone className="size-3" aria-hidden="true" />
                      <span className="font-mono">{c.phone}</span>
                    </p>
                  </div>
                </div>
                <StatusBadge tone={c.available ? "success" : "warning"} label={c.available ? "Available" : "Busy"} />
              </div>
            ))}
            {!couriers.isPending && courierList.length === 0 && (
              <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
                No couriers registered yet. Click “Add courier” to register a rider.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {courierOpen && (
        <OperationDialog
          open
          title="Register courier"
          description="Add a rider to this outlet's active dispatch roster."
          confirm="Register courier"
          pending={addCourier.isPending}
          error={addCourier.isError ? errorMessage(addCourier.error, "Could not register courier.") : undefined}
          onOpenChange={(open) => {
            if (!open) setCourierOpen(false);
          }}
          submit={(form) => {
            addCourier.mutate({
              name: String(form.get("name") ?? "").trim(),
              phone: String(form.get("phone") ?? "").trim(),
              vehicleType,
            });
          }}
        >
          <TextField name="name" label="Courier name" maxLength={100} />
          <TextField name="phone" label="Phone number" maxLength={30} />
          <Field>
            <FieldLabel htmlFor="courier-vehicle-modal">Vehicle</FieldLabel>
            <NativeSelect
              id="courier-vehicle-modal"
              className="w-full"
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
            >
              <NativeSelectOption value="scooter">Scooter</NativeSelectOption>
              <NativeSelectOption value="motorcycle">Motorcycle</NativeSelectOption>
              <NativeSelectOption value="bicycle">Bicycle</NativeSelectOption>
              <NativeSelectOption value="car">Car / Van</NativeSelectOption>
              <NativeSelectOption value="foot">On foot</NativeSelectOption>
            </NativeSelect>
          </Field>
        </OperationDialog>
      )}

      {createOpen && (
        <OperationDialog
          open
          title="New delivery request"
          description="Create a courier dispatch record for an existing order."
          confirm="Create delivery"
          pending={createDelivery.isPending}
          error={createDelivery.isError ? errorMessage(createDelivery.error, "Could not create delivery.") : undefined}
          onOpenChange={(open) => {
            if (!open) setCreateOpen(false);
          }}
          submit={(form) => {
            const feeNpr = Number(form.get("deliveryFee") ?? 0);
            const codNpr = Number(form.get("codCollectible") ?? 0);
            createDelivery.mutate({
              orderSlug: String(form.get("orderSlug") ?? "").trim(),
              deliveryAddress: String(form.get("deliveryAddress") ?? "").trim(),
              instructions: String(form.get("instructions") ?? "").trim() || undefined,
              deliveryFeePaisa: Number.isFinite(feeNpr) && feeNpr > 0 ? Math.round(feeNpr * 100) : 0,
              codCollectiblePaisa: Number.isFinite(codNpr) && codNpr > 0 ? Math.round(codNpr * 100) : 0,
            });
          }}
        >
          <TextField name="orderSlug" label="Order slug" maxLength={100} />
          <TextField name="deliveryAddress" label="Delivery address" maxLength={300} />
          <TextField name="instructions" label="Delivery instructions (optional)" maxLength={300} required={false} />
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField name="deliveryFee" label="Delivery fee (NPR)" type="number" required={false} defaultValue="0" />
            <TextField name="codCollectible" label="COD collectible (NPR)" type="number" required={false} defaultValue="0" />
          </div>
        </OperationDialog>
      )}

      {deliverTarget && (
        <OperationDialog
          open
          title="Confirm delivery & COD"
          description={`Record proof of delivery for Order ${deliverTarget.orderSlug}.`}
          confirm="Mark delivered"
          pending={transition.isPending}
          error={transition.isError ? errorMessage(transition.error, "Could not mark delivered.") : undefined}
          onOpenChange={(open) => {
            if (!open) setDeliverTarget(null);
          }}
          submit={(form) => {
            const collectedNpr = Number(form.get("codCollected") ?? 0);
            transition.mutate({
              deliverySlug: deliverTarget.slug,
              status: "DELIVERED",
              proofNote: String(form.get("proofNote") ?? "").trim(),
              codCollectedPaisa: Number.isFinite(collectedNpr) && collectedNpr >= 0 ? Math.round(collectedNpr * 100) : 0,
              codRemitted: codRemittedCheck,
            });
          }}
        >
          <TextField name="proofNote" label="Proof of delivery note" maxLength={300} defaultValue="Handed to customer" />
          <TextField
            name="codCollected"
            label="COD collected (NPR)"
            type="number"
            required={false}
            defaultValue={(deliverTarget.codCollectiblePaisa / 100).toFixed(2)}
          />
          <Field orientation="horizontal" className="items-center gap-2">
            <Checkbox
              id="cod-remitted-check"
              checked={codRemittedCheck}
              onCheckedChange={(checked) => setCodRemittedCheck(checked === true)}
            />
            <FieldLabel htmlFor="cod-remitted-check">COD remitted to outlet cash drawer</FieldLabel>
          </Field>
        </OperationDialog>
      )}
    </div>
  );
}
