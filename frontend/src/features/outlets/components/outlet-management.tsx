import { useEntitlements } from "@/features/subscriptions/hooks/use-entitlements";
import { useState,type FormEvent } from "react";
import { Plus,Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Alert,AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Field,FieldGroup,FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { Session } from "@/features/auth/types/session.types";
import { parseCash, saleCurrency } from "@/lib/money";
import { errorMessage } from "@/lib/api";
import { useCreateOutlet,useUpdateOutlet } from "@/features/outlets/hooks/use-outlets";
import { type CreateOutletInput,type UpdateOutletInput,type Outlet } from "@/features/outlets/types/outlet.types";

function OutletFormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  initial,
  isPending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  initial?: Outlet;
  isPending: boolean;
  onSubmit: (input: Omit<CreateOutletInput, "currency" | "taxEnabled"> & Pick<UpdateOutletInput, "currency" | "taxEnabled">) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [timeZone, setTimeZone] = useState(initial?.timeZone ?? "Asia/Kathmandu");
  const needsCurrencyReview = initial !== undefined && initial.currency !== saleCurrency;
  const [confirmCurrency, setConfirmCurrency] = useState(false);
  const [disableLegacyTax, setDisableLegacyTax] = useState(false);
  const [taxLabel, setTaxLabel] = useState(initial?.taxLabel ?? "VAT");
  const [taxRatePercent, setTaxRatePercent] = useState(initial ? String(initial.taxRateBps / 100) : "0");
  const [taxInclusive, setTaxInclusive] = useState(initial?.taxInclusive ?? true);
  const [taxId, setTaxId] = useState(initial?.taxId ?? "");
  const [receiptHeader, setReceiptHeader] = useState(initial?.receiptHeader ?? "");
  const [receiptFooter, setReceiptFooter] = useState(initial?.receiptFooter ?? "");
  const [receiptShowTaxId, setReceiptShowTaxId] = useState(initial?.receiptShowTaxId ?? false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Outlet name is required.");
      return;
    }
    const parsedRate = parseCash(taxRatePercent || "0");
    if (parsedRate === null || parsedRate > 10000) {
      setError("Tax rate must be between 0 and 100%.");
      return;
    }
    try {
      await onSubmit({
        name: name.trim(),
        timeZone: timeZone.trim() || "Asia/Kathmandu",
        ...(needsCurrencyReview && confirmCurrency ? { currency: saleCurrency } : {}),
        ...(disableLegacyTax ? { taxEnabled: false } : {}),
        taxLabel: taxLabel.trim() || "VAT",
        taxRateBps: parsedRate,
        taxInclusive,
        taxId: taxId.trim() || null,
        receiptHeader: receiptHeader.trim() || null,
        receiptFooter: receiptFooter.trim() || null,
        receiptShowTaxId,
      });
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, "Could not save outlet settings."));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-2">
          <FieldGroup>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Field>
              <FieldLabel htmlFor="outlet-name">Outlet name</FieldLabel>
              <Input id="outlet-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Lakeside Pokhara" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="outlet-tz">Time zone</FieldLabel>
                <Input id="outlet-tz" value={timeZone} onChange={(e) => setTimeZone(e.target.value)} placeholder="Asia/Kathmandu" />
              </Field>
              <Field>
                <FieldLabel htmlFor="outlet-currency">Currency</FieldLabel>
                <Input id="outlet-currency" value={needsCurrencyReview && !confirmCurrency ? initial.currency : saleCurrency} readOnly />
              </Field>
            </div>

            {needsCurrencyReview && <div className="space-y-2">
              <Alert><AlertDescription>
                New sales and payments are paused. Review historical records and any open payments before confirming NPR.
              </AlertDescription></Alert>
              <Field orientation="horizontal">
                <Checkbox id="outlet-confirm-currency" checked={confirmCurrency} onCheckedChange={(checked) => setConfirmCurrency(checked === true)} />
                <FieldLabel htmlFor="outlet-confirm-currency">Set outlet currency to NPR after review</FieldLabel>
              </Field>
            </div>}

            <div className="rounded-lg border p-3 space-y-3">
              <Alert><AlertDescription>
                Tax activation requires an approved policy. These fields store configuration for review.
                {initial?.taxEnabled && " Sales are paused at this outlet. Review existing transactions before disabling the legacy setting."}
              </AlertDescription></Alert>
              {initial?.taxEnabled && <Field orientation="horizontal">
                <Checkbox id="outlet-disable-legacy-tax" checked={disableLegacyTax} onCheckedChange={(value) => setDisableLegacyTax(value === true)} />
                <FieldLabel htmlFor="outlet-disable-legacy-tax">Disable legacy tax setting after review</FieldLabel>
              </Field>}
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="outlet-tax-label">Tax label</FieldLabel>
                  <Input id="outlet-tax-label" value={taxLabel} onChange={(e) => setTaxLabel(e.target.value)} placeholder="VAT" />
                </Field>
                <Field>
                  <FieldLabel htmlFor="outlet-tax-rate">Tax rate (%)</FieldLabel>
                  <Input id="outlet-tax-rate" type="number" step="0.01" min="0" max="100" value={taxRatePercent} onChange={(e) => setTaxRatePercent(e.target.value)} />
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="outlet-tax-id">Tax / PAN / VAT ID</FieldLabel>
                <Input id="outlet-tax-id" value={taxId} onChange={(e) => setTaxId(e.target.value)} placeholder="PAN-601234567" />
              </Field>
              <div className="flex flex-wrap gap-4">
                <Field orientation="horizontal">
                  <Checkbox id="outlet-tax-inc" checked={taxInclusive} onCheckedChange={(c) => setTaxInclusive(c === true)} />
                  <FieldLabel htmlFor="outlet-tax-inc">Tax inclusive prices</FieldLabel>
                </Field>
                <Field orientation="horizontal">
                  <Checkbox id="outlet-receipt-taxid" checked={receiptShowTaxId} onCheckedChange={(c) => setReceiptShowTaxId(c === true)} />
                  <FieldLabel htmlFor="outlet-receipt-taxid">Print Tax ID on receipt</FieldLabel>
                </Field>
              </div>
            </div>

            <Field>
              <FieldLabel htmlFor="outlet-receipt-header">Receipt header</FieldLabel>
              <Input id="outlet-receipt-header" value={receiptHeader} onChange={(e) => setReceiptHeader(e.target.value)} placeholder="Welcome to our café" />
            </Field>
            <Field>
              <FieldLabel htmlFor="outlet-receipt-footer">Receipt footer</FieldLabel>
              <Input id="outlet-receipt-footer" value={receiptFooter} onChange={(e) => setReceiptFooter(e.target.value)} placeholder="Thank you for visiting!" />
            </Field>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>Cancel</Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Spinner data-icon="inline-start" aria-hidden="true" />}
                {submitLabel}
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CreateOutletButton({ session }: { session: Session }) {
  const [open, setOpen] = useState(false);
  const createOutlet = useCreateOutlet(session);
  const access = useEntitlements(session).data;
  const blocked = access?.limits.max_outlets?.canCreate === false || access?.limits.max_registers?.canCreate === false;
  if (!session.permissions.includes("outlet.create")) return null;

  return (
    <>
      <Button type="button" disabled={blocked} onClick={() => setOpen(true)}>
        <Plus data-icon="inline-start" aria-hidden="true" />
        New outlet
      </Button>
      {open && (
        <OutletFormDialog
          open={open}
          onOpenChange={setOpen}
          title="Create outlet"
          description="Provision a new café branch with a default register, prep stations, and tax settings."
          submitLabel="Create outlet"
          isPending={createOutlet.isPending}
          onSubmit={async (input) => {
            await createOutlet.mutateAsync({ ...input, currency: saleCurrency, taxEnabled: false, seedDefaults: true });
            toast.success("Outlet created.");
          }}
        />
      )}
    </>
  );
}

export function EditOutletButton({ session, outlet }: { session: Session; outlet: Outlet }) {
  const [open, setOpen] = useState(false);
  const updateOutlet = useUpdateOutlet(session, outlet.slug);
  if (!session.permissions.includes("outlet.settings.manage")) return null;

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Settings2 data-icon="inline-start" aria-hidden="true" />
        Settings
      </Button>
      {open && (
        <OutletFormDialog
          open={open}
          onOpenChange={setOpen}
          title={`Settings · ${outlet.name}`}
          description="Configure locale, currency, tax, and receipt printing details for this outlet."
          submitLabel="Save settings"
          initial={outlet}
          isPending={updateOutlet.isPending}
          onSubmit={async (input) => {
            await updateOutlet.mutateAsync(input);
            toast.success("Outlet settings saved.");
          }}
        />
      )}
    </>
  );
}
