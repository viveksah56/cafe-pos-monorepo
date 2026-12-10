import { NativeSelect,NativeSelectOption } from "@/components/ui/native-select";
import { useState } from "react";
import type { Session } from "@/features/auth/types/session.types";
import { money,parseCash } from "@/lib/money";
import { useCounterCommand,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { type Receipt } from "@/features/billing/types/receipt.types";
import { type Register } from "@/features/cash-register/types/register.types";
import { ChoiceField,OperationDialog,TextField } from "@/components/dialogs/operation-dialog";
import { errorMessage } from "@/lib/api";
import { tenderLabel } from "@/features/billing/types/billing.types";

export function RefundDialog({ session, outlet, slug, close }: { session: Session; outlet: string; slug: string; close: () => void }) {
  const query = useCounterQuery<Receipt>(session, outlet, "/counter/receipts/" + slug);
  const registers = useCounterQuery<Register[]>(session, outlet, "/counter/registers", session.permissions.includes("drawer.view"));
  const command = useCounterCommand<{ slug: string; refundedPaisa: number }>(session, outlet);
  const [selection, setSelection] = useState("");
  const [error, setError] = useState("");
  const receipt = query.data;
  const choices = (receipt?.tenders ?? []).map((entry) => ({
    ...entry,
    remaining: entry.amountPaisa - (receipt?.refunds ?? []).filter((refund) => refund.tenderSlug === entry.slug).reduce((sum, refund) => sum + refund.amountPaisa, 0),
  })).filter((entry) => entry.remaining > 0);
  const tender = choices.find((entry) => entry.slug === selection) ?? choices[0];
  const isCash = !receipt?.billSlug || tender?.method === "cash";
  const remaining = receipt?.billSlug ? tender?.remaining ?? 0 : (receipt?.totalPaisa ?? 0) - (receipt?.refundedPaisa ?? 0);
  const drawers = (registers.data ?? []).flatMap((row) => row.drawer?.status === "open" ? [{ name: row.name, drawer: row.drawer }] : []);

  return <OperationDialog title="Record refund" description={receipt?.number ?? "Choose the original payment and refund amount."}
    open pending={command.isPending} confirm="Record refund" disabled={!remaining || (isCash && !drawers.length)}
    onOpenChange={(open) => { if (!open) close(); }}
    error={error || (query.isError ? errorMessage(query.error, "Could not load receipt.") : command.isError ? errorMessage(command.error, "Could not record refund.") : undefined)}
    submit={(form) => {
      const amountPaisa = parseCash(String(form.get("amount") ?? ""));
      if (!amountPaisa || amountPaisa > remaining) {
        setError("Enter a positive amount within the remaining refundable balance.");
        return;
      }
      const drawer = drawers.find(({ drawer }) => drawer.slug === form.get("drawer"))?.drawer;
      setError("");
      command.mutate({
        endpoint: "/billing/receipts/" + slug + "/refunds", body: {
          tenderSlug: tender?.slug, amountPaisa, reason: form.get("reason"),
          ...(isCash ? { drawerSlug: drawer?.slug, expectedDrawerVersion: drawer?.version } : { reference: form.get("reference") }),
        }
      }, { onSuccess: close });
    }}>
    {query.isPending && <p role="status">Loading receipt…</p>}
    {receipt?.billSlug && <label className="grid gap-2 text-sm font-medium">Original payment
      <NativeSelect className="w-full max-w-full" value={tender?.slug ?? ""} onChange={(event) => setSelection(event.target.value)}>
        {choices.map((entry) => <NativeSelectOption key={entry.slug} value={entry.slug}>{tenderLabel[entry.method]} · {money(entry.remaining)} remaining</NativeSelectOption>)}
      </NativeSelect>
    </label>}
    {receipt && remaining > 0 && <>
      <p className="text-sm text-muted-foreground">Refundable balance {money(remaining)}</p>
      {isCash ? drawers.length ? <ChoiceField name="drawer" label="Refund drawer"
        options={drawers.map(({ name, drawer }) => ({ value: drawer.slug, label: name + " · " + money(drawer.expectedPaisa) }))} />
        : <p>Open a drawer before recording a cash refund.</p> : <>
        <p className="text-sm text-muted-foreground">Complete the refund with the provider and enter its refund reference.</p>
        <TextField name="reference" label="External refund reference" maxLength={100} />
      </>}
      <TextField key={tender?.slug ?? "cash"} name="amount" label="Refund amount (NPR)" defaultValue={(remaining / 100).toFixed(2)} />
      <TextField name="reason" label="Refund reason" maxLength={500} />
    </>}
    {receipt && !remaining && <p>This receipt has no refundable balance.</p>}
  </OperationDialog>;
}
