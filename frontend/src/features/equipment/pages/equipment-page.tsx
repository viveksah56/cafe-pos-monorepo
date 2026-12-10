import { useEntitlements } from "@/features/subscriptions/hooks/use-entitlements";
import { NativeSelect,NativeSelectOption } from "@/components/ui/native-select";
import { useState } from "react";
import { Coffee,CookingPot,Laptop,LayoutGrid,List,Monitor,Pencil,Plus,Printer } from "lucide-react";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge } from "@/components/data-display/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card";
import { Tooltip,TooltipContent,TooltipTrigger } from "@/components/ui/tooltip";
import type { Session } from "@/features/auth/types/session.types";
import { useCounterCommand,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { type Station } from "@/features/kitchen/types/prep.types";
import { errorMessage } from "@/lib/api";
import { devicesService } from "@/features/devices/api/devices.api";
import { ChoiceField,OperationDialog,TextField } from "@/components/dialogs/operation-dialog";

type Register = { slug: string; name: string };
type Device = { slug: string; label: string; kind: string; station: string | null; status: string };
type Action = { type: "register" | "station"; row?: Register } | { type: "enroll" } | { type: "revoke"; device: Device };
type Result = { deviceSlug: string; enrollmentCode: string; expiresAt: string };

export function EquipmentPage({ session, outlet }: { session: Session; outlet: string }) {
  const can = (grant: string) => session.permissions.includes(grant);
  const registers = useCounterQuery<Register[]>(session, outlet, "/equipment/registers", can("register.manage"));
  const stations = useCounterQuery<Station[]>(session, outlet, "/prep/stations", can("station.view"));
  const devices = useCounterQuery<Device[]>(session, outlet, "/equipment/devices", can("device.enroll"));
  const quota = useEntitlements(session).data?.limits;
  const change = useCounterCommand<Result | { slug: string }>(session, outlet);
  const [action, setAction] = useState<Action>();
  const [kind, setKind] = useState("register");
  const [code, setCode] = useState<Result>();
  const [revokeError, setRevokeError] = useState("");
  const [revoking, setRevoking] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "card">("list");

  function start(next: Action) {
    change.reset();
    setCode(undefined);
    setRevokeError("");
    setKind("register");
    setAction(next);
  }

  async function revoke(device: Device) {
    setRevoking(true);
    setRevokeError("");
    try {
      await devicesService.revokeDevice(outlet, device.slug, session.csrfToken);
      setAction(undefined);
      await devices.refetch();
    } catch (error) {
      setRevokeError(errorMessage(error, "Could not revoke the device."));
    } finally {
      setRevoking(false);
    }
  }

  const titles = { enroll: "Enroll device", revoke: "Revoke device", register: "Register", station: "Preparation station" };
  return <div className="grid min-w-0 gap-5">
    <div className="grid gap-3 sm:grid-cols-3">
      <KpiCard label="Registers" value={registers.data?.length ?? 0} />
      <KpiCard label="Preparation stations" value={stations.data?.length ?? 0} />
      <KpiCard label="Enrolled devices" value={devices.data?.length ?? 0} />
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm text-muted-foreground">Manage cash registers, kitchen/bar stations, and enrolled terminals.</span>
      <div className="inline-flex items-center rounded-lg border border-input bg-card p-0.5" role="group" aria-label="Equipment layout">
        <Tooltip>
          <TooltipTrigger render={<Button type="button" size="icon-sm" variant={viewMode === "list" ? "default" : "ghost"} aria-label="List view" aria-pressed={viewMode === "list"} onClick={() => setViewMode("list")}><List className="size-4" aria-hidden="true" /></Button>} />
          <TooltipContent>List view</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<Button type="button" size="icon-sm" variant={viewMode === "card" ? "default" : "ghost"} aria-label="Card view" aria-pressed={viewMode === "card"} onClick={() => setViewMode("card")}><LayoutGrid className="size-4" aria-hidden="true" /></Button>} />
          <TooltipContent>Card view</TooltipContent>
        </Tooltip>
      </div>
    </div>
    {(registers.isError || stations.isError || devices.isError) && <p role="alert" className="text-sm text-destructive">Could not load all equipment records.</p>}
    {(registers.isLoading || stations.isLoading || devices.isLoading) && <p role="status" className="text-sm text-muted-foreground">Loading outlet equipment…</p>}
    {can("register.manage") && <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2 font-display text-base"><Monitor className="size-4 text-primary" aria-hidden="true" /> Registers</CardTitle>
          <CardDescription>Cash drawers and POS counters at this outlet.</CardDescription>
        </div>
        <Button type="button" disabled={quota?.max_registers?.canCreate === false} onClick={() => start({ type: "register" })}>
          <Plus className="size-4" aria-hidden="true" /> Add register
        </Button>
      </CardHeader>
      <CardContent>
        <div className={viewMode === "card" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "divide-y rounded-xl border bg-background/60"}>
          {registers.data?.map((row) => (
            <div key={row.slug} className={viewMode === "card" ? "flex items-center justify-between gap-3 rounded-xl border bg-background/60 p-3.5" : "flex items-center justify-between gap-2 px-4 py-3"}>
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Monitor className="size-4" aria-hidden="true" /></span>
                <span className="font-medium">{row.name}</span>
              </div>
              <Tooltip>
                <TooltipTrigger render={<Button variant="outline" size="icon-sm" type="button" aria-label={`Rename ${row.name}`} onClick={() => start({ type: "register", row })}><Pencil className="size-3.5" aria-hidden="true" /></Button>} />
                <TooltipContent>Rename register</TooltipContent>
              </Tooltip>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>}
    {can("station.view") && <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2 font-display text-base"><CookingPot className="size-4 text-primary" aria-hidden="true" /> Preparation stations</CardTitle>
          <CardDescription>Bar and kitchen prep queues that receive order tickets.</CardDescription>
        </div>
        {can("station.manage") && <Button type="button" onClick={() => start({ type: "station" })}><Plus className="size-4" aria-hidden="true" /> Add station</Button>}
      </CardHeader>
      <CardContent>
        <div className={viewMode === "card" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "divide-y rounded-xl border bg-background/60"}>
          {stations.data?.map((row) => {
            const Icon = row.kind === "bar" ? Coffee : CookingPot;
            return (
              <div key={row.slug} className={viewMode === "card" ? "flex items-center justify-between gap-3 rounded-xl border bg-background/60 p-3.5" : "flex items-center justify-between gap-2 px-4 py-3"}>
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Icon className="size-4" aria-hidden="true" /></span>
                  <div>
                    <p className="font-medium">{row.name}</p>
                    <Badge variant="secondary" className="mt-0.5 text-[10px] capitalize">{row.kind}</Badge>
                  </div>
                </div>
                {can("station.manage") && (
                  <Tooltip>
                    <TooltipTrigger render={<Button variant="outline" size="icon-sm" type="button" aria-label={`Rename ${row.name}`} onClick={() => start({ type: "station", row })}><Pencil className="size-3.5" aria-hidden="true" /></Button>} />
                    <TooltipContent>Rename station</TooltipContent>
                  </Tooltip>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>}
    {can("device.enroll") && <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2 font-display text-base"><Laptop className="size-4 text-primary" aria-hidden="true" /> Devices</CardTitle>
          <CardDescription>Enrolled POS terminals, receipt printers, and KDS displays.</CardDescription>
        </div>
        <Button type="button" disabled={quota?.max_devices?.canCreate === false} onClick={() => start({ type: "enroll" })}>
          <Plus className="size-4" aria-hidden="true" /> Enroll device
        </Button>
      </CardHeader>
      <CardContent>
        {devices.isSuccess && !devices.data.length && (
          <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">No devices enrolled at this outlet.</p>
        )}
        {!!devices.data?.length && (
          <div className={viewMode === "card" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "divide-y rounded-xl border bg-background/60"}>
            {devices.data.map((row) => {
              const Icon = row.kind === "printer" ? Printer : Laptop;
              return (
                <div key={row.slug} className={viewMode === "card" ? "flex flex-col justify-between gap-3 rounded-xl border bg-background/60 p-3.5" : "flex flex-wrap items-center justify-between gap-2 px-4 py-3"}>
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Icon className="size-4" aria-hidden="true" /></span>
                    <div>
                      <p className="font-medium">{row.label}</p>
                      <p className="text-xs text-muted-foreground">{row.kind}{row.station ? ` · ${row.station}` : ""}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={row.status === "revoked" ? "danger" : "success"} label={row.status} />
                    {row.status !== "revoked" && <Button variant="ghost" size="sm" type="button" onClick={() => start({ type: "revoke", device: row })}>Revoke</Button>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>}
    {action && <OperationDialog open title={titles[action.type]} description={action.type === "revoke"
      ? `Remove API access for ${action.device.label}.` : action.type === "enroll" ? "Generate a one-time code for the selected hardware client." : "Set the name staff see at this outlet."}
      pending={change.isPending || revoking} disabled={Boolean(code) || (action.type === "enroll" && kind === "kds" && !stations.data?.length)}
      confirm={action.type === "revoke" ? "Revoke access" : action.type === "enroll" ? "Generate code" : "Save"}
      error={revokeError || (change.isError ? errorMessage(change.error, "Could not update equipment.") : undefined)}
      onOpenChange={(open) => { if (!open) { setCode(undefined); setAction(undefined); } }}
      submit={(form) => {
        const name = form.get("name");
        if (action.type === "revoke") { void revoke(action.device); return; }
        if (action.type === "enroll") {
          const stationSlug = kind === "kds" ? form.get("station") : undefined;
          change.mutate({ endpoint: "/device-enrollments", body: { name, kind, stationSlug } }, {
            onSuccess: (result) => { if ("enrollmentCode" in result) setCode(result); },
          });
          return;
        }
        const root = "/equipment/" + (action.type === "register" ? "registers" : "stations");
        change.mutate(action.row ? { endpoint: root + "/" + action.row.slug, method: "patch", body: { name } }
          : { endpoint: root, body: { name, ...(action.type === "station" && { kind: form.get("kind") }) } },
          { onSuccess: () => setAction(undefined) });
      }}>
      {code ? <div className="grid gap-2">
        <p className="text-sm">Share this code with the device operator. It expires at {new Date(code.expiresAt).toLocaleTimeString()}.</p>
        <p className="select-all break-all rounded border p-2 font-mono text-sm" aria-label="Enrollment code">{code.enrollmentCode}</p>
      </div> : action.type !== "revoke" && <TextField name="name" label="Name" maxLength={160}
        defaultValue={action.type === "station" || action.type === "register" ? action.row?.name : undefined} />}
      {action.type === "station" && !action.row && <ChoiceField name="kind" label="Station type" options={[{ value: "bar", label: "Bar" }, { value: "kitchen", label: "Kitchen" }]} />}
      {action.type === "enroll" && !code && <>
        <label className="grid gap-1 text-sm font-medium">Device type
          <NativeSelect value={kind} onChange={(event) => setKind(event.target.value)} className="w-full max-w-full">
            <NativeSelectOption value="register">Register</NativeSelectOption><NativeSelectOption value="printer">Printer</NativeSelectOption><NativeSelectOption value="kds">Kitchen display</NativeSelectOption>
          </NativeSelect>
        </label>
        {kind === "kds" && <ChoiceField name="station" label="Preparation station"
          options={(stations.data ?? []).map(({ slug, name }) => ({ value: slug, label: name }))} />}
      </>}
    </OperationDialog>}
  </div>;
}
