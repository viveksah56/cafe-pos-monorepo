import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field,FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { money,parseCash } from "@/lib/money";
import { OperationDialog,TextField } from "@/components/dialogs/operation-dialog";

export type PlanItem = { key: string; name: string; quantity: number; unitPaisa: number };
export type Plan = {
  groups?: { key: string; quantity: number }[][];
  discountPaisa?: number; chargePaisa?: number; reason?: string;
};

export function BillPlan({ items, approval, pending, error, close, save }: {
  items: PlanItem[]; approval: boolean; pending: boolean; error?: string; close: () => void; save: (plan: Plan) => void;
}) {
  const [count, setCount] = useState(1);
  const [validation, setValidation] = useState("");
  return <OperationDialog title="Checkout and split bills" wide description="Use one bill or assign each item quantity to a separate bill."
    open pending={pending} error={validation || error} confirm="Save bills"
    onOpenChange={(open) => { if (!open) close(); }}
    submit={(form) => {
      const discountPaisa = parseCash(String(form.get("discount") || "0"));
      const chargePaisa = parseCash(String(form.get("charge") || "0"));
      const reason = String(form.get("reason") ?? "").trim() || undefined;
      if (discountPaisa === null || chargePaisa === null || (Boolean(discountPaisa || chargePaisa) && !reason)) {
        setValidation("Enter valid adjustments and a reason.");
        return;
      }
      const groups = count > 1 ? Array.from({ length: count }, (_, index) => items.map(({ key }) =>
        ({ key, quantity: Number(form.get(key + ":" + index) ?? 0) })).filter(({ quantity }) => quantity > 0)) : undefined;
      if (groups && (groups.some((group) => !group.length) ||
        items.some((line) => groups.flat().filter((item) => item.key === line.key).reduce((total, item) => total + item.quantity, 0) !== line.quantity))) {
        setValidation("Every bill needs an item. Assign each quantity exactly once.");
        return;
      }
      setValidation("");
      save({ groups, discountPaisa: discountPaisa || undefined, chargePaisa: chargePaisa || undefined, reason });
    }}>
    <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
    <section className="grid gap-3 rounded-lg border bg-muted p-4" aria-label="Order summary">
      <h3 className="font-display font-semibold">Order summary</h3>
      <ul className="grid gap-2">{items.map((item) => <li key={item.key} className="flex justify-between gap-2 border-b pb-2 text-sm">
        <span>{item.quantity} × {item.name}</span><span className="shrink-0 font-mono tabular-nums">{money(item.quantity * item.unitPaisa)}</span>
      </li>)}</ul>
    </section>
    <div className="grid min-w-0 gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="font-semibold">Subtotal {money(items.reduce((sum, line) => sum + line.quantity * line.unitPaisa, 0))}</p>
      <Button type="button" variant="outline" disabled={count === 12 || items.reduce((sum, line) => sum + line.quantity, 0) <= count} onClick={() => setCount((number) => number + 1)}>
        <Plus data-icon="inline-start" /> Add bill
      </Button>
    </div>
    {count > 1 && <>
      <Button type="button" variant="ghost" className="justify-self-start" onClick={() => setCount((number) => number - 1)}>Remove last bill</Button>
      <div className="grid gap-2">
        {items.map((line, lineIndex) => <fieldset key={line.key} className="grid gap-2 rounded-lg border p-3">
          <legend className="px-1 text-sm font-medium">{line.quantity} × {line.name}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: count }, (_, index) => <Field key={index}>
              <FieldLabel htmlFor={`split-${lineIndex}-${index}`}>Bill {index + 1}</FieldLabel>
              <Input id={`split-${lineIndex}-${index}`} name={line.key + ":" + index} type="number" min={0} max={line.quantity}
                defaultValue={index ? 0 : line.quantity} required />
            </Field>)}
          </div>
        </fieldset>)}
      </div>
    </>}
    {approval && <div className="grid gap-3 rounded-lg border p-3">
      <p className="font-medium">Supervisor adjustments</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <TextField name="discount" label="Discount (NPR)" required={false} />
        <TextField name="charge" label="Service charge (NPR)" required={false} />
      </div>
      <TextField name="reason" label="Adjustment reason" required={false} maxLength={500} />
    </div>}
    </div></div>
  </OperationDialog>;
}
