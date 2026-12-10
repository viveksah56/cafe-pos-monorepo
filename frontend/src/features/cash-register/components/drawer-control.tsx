import { useId,useState,type FormEvent } from "react";
import { Banknote,Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle,DialogTrigger } from "@/components/ui/dialog";
import { Field,FieldGroup,FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import type { Session } from "@/features/auth/types/session.types";
import { money,parseCash } from "@/lib/money";
import { useCounterCommand } from "@/features/pos/hooks/use-counter";
import { type Drawer,type Register } from "@/features/cash-register/types/register.types";

import { ChoiceField,OperationDialog,TextField } from "@/components/dialogs/operation-dialog";

export function DrawerControl({ session, outlet, register }: { session: Session; outlet: string; register: Register }) {
  const drawer = register.drawer;
  const canOpen = session.permissions.includes("drawer.open");
  const canClose = session.permissions.includes("drawer.close");
  const canApprove = session.permissions.includes("approval.decide");

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4" aria-label="Cash drawer">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Wallet className="size-5" aria-hidden /></span>
        <div>
          <p className="font-semibold">{register.name}</p>
          <p className="text-sm text-muted-foreground">
            {drawer ? `Expected ${money(drawer.expectedPaisa)} · ${drawer.businessDate}` : "Open a drawer to take cash sales."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={drawer?.status === "open" ? "secondary" : "outline"}>{drawer?.status === "review" ? "Needs review" : drawer ? "Drawer open" : "Drawer closed"}</Badge>
        {drawer?.status === "open" && session.permissions.includes("drawer.move_cash") && <CashMovement session={session} outlet={outlet} drawer={drawer} />}
        {((!drawer && canOpen) || (drawer && canClose && (drawer.status !== "review" || canApprove))) &&
          <DrawerDialog key={drawer?.slug ?? "open"} session={session} outlet={outlet} register={register} />}
      </div>
    </section>
  );
}

function DrawerDialog({ session, outlet, register }: { session: Session; outlet: string; register: Register }) {
  const drawer = register.drawer;
  const [open, setOpen] = useState(false);
  const formId = useId();
  const [counts, setCounts] = useState<Record<number, string>>({});
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [countingDrawer, setCountingDrawer] = useState<Drawer | null>(null);
  const mutation = useCounterCommand<Drawer>(session, outlet);
  const value = parseCash(amount);
  const requiresReason = countingDrawer && value !== null && value !== countingDrawer.expectedPaisa;
  const drawerChanged = Boolean(countingDrawer && countingDrawer.version !== drawer?.version);
  const label = drawer?.status === "review" ? "Review drawer" : drawer ? "Close drawer" : "Open drawer";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value === null || drawerChanged || (requiresReason && !reason.trim()) || mutation.isPending) return;
    mutation.mutate(countingDrawer ? {
      endpoint: "/counter/drawers/" + countingDrawer.slug + "/close",
      body: { expectedVersion: countingDrawer.version, countedPaisa: value, reason: reason.trim() || undefined },
    } : {
      endpoint: "/counter/registers/" + register.slug + "/open",
      body: { openingFloatPaisa: value },
    }, {
      onSuccess: () => { setOpen(false); setAmount(""); setReason(""); },
    });
  }

  return (
    <Dialog open={open} onOpenChange={(value) => {
      if (!mutation.isPending) {
        if (value) {
          mutation.reset();
          setCounts({});
          setCountingDrawer(drawer);
          setAmount(drawer?.countedPaisa != null ? (drawer.countedPaisa / 100).toFixed(2) : "");
          setReason(drawer?.closeReason ?? "");
        }
        setOpen(value);
      }
    }}>
      <DialogTrigger render={<Button type="button" variant={drawer ? "outline" : "default"} />}>
        <Banknote data-icon="inline-start" aria-hidden /> {label}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            {countingDrawer ? `The register expects ${money(countingDrawer.expectedPaisa)}. Enter the cash counted in the drawer.` : "Count the starting cash before opening the register."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={formId + "-amount"}>{drawer ? "Cash counted (NPR)" : "Opening cash (NPR)"}</FieldLabel>
              <Input id={formId + "-amount"} className="h-10" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} required />
            </Field>
            {countingDrawer && <details className="rounded-lg border bg-muted p-3">
              <summary className="text-sm font-semibold">Count by denomination</summary>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[1000, 500, 100, 50, 20, 10, 5, 2, 1].map((denomination) =>
                  <Field key={denomination}>
                    <FieldLabel htmlFor={formId + "-" + denomination}>NPR {denomination}</FieldLabel>
                    <Input id={formId + "-" + denomination} type="number" inputMode="numeric" min={0} max={9999}
                      value={counts[denomination] ?? ""} onChange={(event) => {
                        const number = event.target.value;
                        if (!/^\d{0,4}$/.test(number)) return;
                        const next = { ...counts, [denomination]: number };
                        const tally = Object.entries(next).reduce((sum, [note, quantity]) => sum + Number(note) * Number(quantity), 0);
                        setCounts(next);
                        setAmount(String(tally));
                      }} />
                  </Field>)}
              </div>
            </details>}
            {requiresReason && <Field>
              <FieldLabel htmlFor={formId + "-reason"}>Reason for cash difference</FieldLabel>
              <Input id={formId + "-reason"} maxLength={500} className="h-10" value={reason} onChange={(event) => setReason(event.target.value)} required />
            </Field>}
          </FieldGroup>
          {drawerChanged && <p role="alert" className="text-sm text-destructive">The drawer balance changed. Reopen this dialog and count the cash again.</p>}
          {mutation.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(mutation.error, "Could not update the drawer.")}</p>}
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending || drawerChanged || value === null || Boolean(requiresReason && !reason.trim())}>
              {mutation.isPending ? "Saving…" : label}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CashMovement({ session, outlet, drawer }: { session: Session; outlet: string; drawer: Drawer }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(drawer.version);
  const move = useCounterCommand<{ slug: string }>(session, outlet);
  const changed = version !== drawer.version;
  return <OperationDialog title="Record cash movement" label="Cash in or out" description="Use this for cash added to or removed from the register outside a sale."
    open={open} onOpenChange={(next) => { setOpen(next); setVersion(drawer.version); move.reset(); setError(""); }} pending={move.isPending}
    disabled={open && changed} error={changed ? "The drawer changed. Reopen this form and check the balance." :
      error || (move.isError ? errorMessage(move.error, "Could not record the movement.") : undefined)}
    submit={(data) => {
      const amountPaisa = parseCash(String(data.get("amount") ?? ""));
      if (!amountPaisa) { setError("Enter a positive cash amount."); return; }
      setError("");
      move.mutate({
        endpoint: "/counter/drawers/" + drawer.slug + "/movements", body: {
          expectedVersion: version, direction: data.get("direction"), amountPaisa, reason: data.get("reason"),
        }
      }, { onSuccess: () => setOpen(false) });
    }}>
    <ChoiceField name="direction" label="Movement" options={[{ value: "in", label: "Cash in" }, { value: "out", label: "Cash out" }]} />
    <TextField name="amount" label="Amount (NPR)" />
    <TextField name="reason" label="Reason" maxLength={500} />
  </OperationDialog>;
}
