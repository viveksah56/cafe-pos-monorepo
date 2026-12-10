import { NativeSelect,NativeSelectOption } from "@/components/ui/native-select";
import { useRef,useState,type FormEvent } from "react";
import { Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Alert,AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Field,FieldError,FieldGroup,FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { Session } from "@/features/auth/types/session.types";
import { counterKey } from "@/features/pos/hooks/use-counter";
import { apiErrorCode,fieldErrorMessage } from "@/lib/api-error";
import { errorMessage } from "@/lib/api";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { tenderLabel,type GatewayMode,type GatewayProvider } from "@/features/billing/types/billing.types";

import { merchantConfigService } from "@/features/payments/api/merchant-config.api";
import { type GatewayRow } from "@/features/payments/types/merchant-config.types";

export function GatewaySettingsPanel({ session, outlet }: { session: Session; outlet: string }) {
  const canView = session.permissions.includes("outlet.settings.view");
  const canManage = session.permissions.includes("outlet.settings.manage");
  const gateways = useQuery({
    queryKey: [...counterKey(session, outlet), "/billing/gateways"],
    enabled: canView,
    queryFn: ({ signal }) => merchantConfigService.list(outlet, signal),
  });
  const [editing, setEditing] = useState<GatewayProvider | null>(null);

  if (!canView) return null;

  const byProvider = new Map((gateways.data?.data ?? []).map((row) => [row.provider, row]));

  return (
    <section className="rounded-xl border bg-card p-5 shadow-md" aria-labelledby="gateway-settings-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="gateway-settings-heading" className="font-display text-base font-semibold">Payment gateways</h3>
          <p className="text-xs text-muted-foreground">Configure the payment providers available for this outlet.</p>
        </div>
      </div>
      {gateways.isPending && <p className="mt-3 text-sm text-muted-foreground" role="status">Loading payment gateways…</p>}
      {gateways.isError && <Alert variant="destructive" className="mt-3"><AlertDescription>
        <div className="flex flex-wrap items-center gap-2">Could not load payment gateways.
          <Button variant="outline" type="button" onClick={() => void gateways.refetch()}>Retry</Button></div>
      </AlertDescription></Alert>}
      <div className="mt-3 grid gap-2.5 @xl:grid-cols-2">
        {gateways.data?.meta.supportedProviders.map((provider) => {
          const row = byProvider.get(provider);
          return (
            <div key={provider} className="flex items-center justify-between gap-2 rounded-lg border bg-secondary/40 p-3 text-sm">
              <div className="min-w-0">
                <p className="font-display font-semibold">{tenderLabel[provider]}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <Badge variant={row?.configurationStatus === "locally_configured" ? "secondary" : "outline"} className="font-mono text-[10px] uppercase">
                    {row ? (row.configurationStatus === "blocked" ? "Unavailable" : row.enabled ? row.mode : "disabled") : "not configured"}
                  </Badge>
                  {row ? <span className="text-xs text-muted-foreground">Credential v{row.credentialVersion}</span> : null}
                </div>
              </div>
              {canManage && (
                <Button type="button" variant="outline" size="sm" onClick={() => setEditing(provider)}>
                  <Settings2 className="size-3.5" aria-hidden />
                  <span className="sr-only">Configure {tenderLabel[provider]}</span>
                </Button>
              )}
            </div>
          );
        })}
      </div>
      {editing && (
        <GatewayConfigDialog
          session={session}
          outlet={outlet}
          provider={editing}
          existing={byProvider.get(editing)}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

function GatewayConfigDialog({
  session,
  outlet,
  provider,
  existing,
  onClose,
}: {
  session: Session;
  outlet: string;
  provider: GatewayProvider;
  existing?: GatewayRow;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const confirmation = useRef<{ input: string; key: string } | null>(null);
  const [mode, setMode] = useState<GatewayMode>(existing?.mode ?? "sandbox");
  const [enabled, setEnabled] = useState(existing?.enabled ?? true);
  const [merchantId, setMerchantId] = useState(existing?.merchantId ?? "");
  const [secretKey, setSecretKey] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [merchantError, setMerchantError] = useState<string>();
  const [secretError, setSecretError] = useState<string>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setMerchantError(undefined);
    setSecretError(undefined);
    const secret = secretKey.trim();
    const merchant = merchantId.trim();
    const secretRequired = !existing || existing.merchantId !== merchant || existing.mode !== mode;
    const invalidMerchant = merchant.length < 2 || merchant.length > 120;
    const invalidSecret = ((secretRequired || Boolean(secret)) && secret.length < 6) || secret.length > 256;
    if (invalidMerchant || invalidSecret) {
      if (invalidMerchant) setMerchantError("Enter a merchant code between 2 and 120 characters.");
      if (invalidSecret) setSecretError("Enter a merchant secret between 6 and 256 characters.");
      return;
    }
    const body = { mode, enabled, merchantId: merchant, ...(secret ? { secretKey: secret } : {}) };
    const input = JSON.stringify(body);
    if (confirmation.current?.input !== input) confirmation.current = { input, key: crypto.randomUUID() };
    setPending(true);
    try {
      await merchantConfigService.save(outlet, provider, body, session.csrfToken, confirmation.current.key);
      confirmation.current = null;
      setSecretKey("");
      const key = counterKey(session, outlet);
      void client.invalidateQueries({
        queryKey: key,
        predicate: ({ queryKey }) => ["/billing/gateways", "/billing/methods"].includes(String(queryKey[key.length])),
      });
      toast.success(tenderLabel[provider] + " settings saved.");
      onClose();
    } catch (err) {
      const merchantIssue = fieldErrorMessage(err, "merchantId");
      const secretIssue = fieldErrorMessage(err, "secretKey") ??
        (apiErrorCode(err) === "GATEWAY_SECRET_REQUIRED" ? "Enter the merchant secret for this profile." : undefined);
      setMerchantError(merchantIssue);
      setSecretError(secretIssue);
      if (!merchantIssue && !secretIssue) setError(errorMessage(err, "Could not save gateway configuration."));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configure {tenderLabel[provider]}</DialogTitle>
          <DialogDescription>Store merchant credentials for this outlet. Secret keys are write-only.</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="mt-2">
          <FieldGroup>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Field>
              <FieldLabel htmlFor="gw-mode">Mode</FieldLabel>
              <NativeSelect
                id="gw-mode"
                className="w-full max-w-full"
                value={mode}
                onChange={(e) => setMode(e.target.value as GatewayMode)}
              >
                <NativeSelectOption value="sandbox">Sandbox / Test</NativeSelectOption>
                <NativeSelectOption value="live">Live / Production</NativeSelectOption>
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="gw-merchant">Merchant / Product Code</FieldLabel>
              <Input id="gw-merchant" aria-invalid={Boolean(merchantError)} aria-describedby={merchantError ? "gw-merchant-error" : undefined} value={merchantId} onChange={(e) => { setMerchantId(e.target.value); setMerchantError(undefined); }} placeholder={provider === "esewa" ? "Merchant product code" : "Merchant profile ID"} />
              {merchantError && <FieldError id="gw-merchant-error">{merchantError}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="gw-secret">Secret Key</FieldLabel>
              <Input id="gw-secret" type="password" aria-invalid={Boolean(secretError)} aria-describedby={secretError ? "gw-secret-error" : undefined} value={secretKey} onChange={(e) => { setSecretKey(e.target.value); setSecretError(undefined); }} autoComplete="new-password" placeholder={existing ? "Leave blank to keep the current secret" : "Enter secret key"} />
              {secretError && <FieldError id="gw-secret-error">{secretError}</FieldError>}
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="gw-enabled" checked={enabled} onCheckedChange={(c) => setEnabled(c === true)} />
              <FieldLabel htmlFor="gw-enabled">Enable {tenderLabel[provider]} at this outlet</FieldLabel>
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose} disabled={pending}>Cancel</Button>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner data-icon="inline-start" aria-hidden="true" />}
                Save gateway
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
