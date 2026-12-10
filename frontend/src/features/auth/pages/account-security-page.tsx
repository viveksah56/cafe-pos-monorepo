import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { SurfacePanel, SurfacePanelBody, SurfacePanelHeader } from "@/components/common/surface-panel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { authService } from "@/features/auth/api/auth.api";

export function AccountSecurityPage() {
  return (
    <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
      <PageHeader
        title="Account security"
        subtitle="Manage TOTP two-factor authentication and single-use recovery codes."
        icon={<ShieldCheck className="size-5" aria-hidden="true" />}
      />
      <AccountSecurityCard />
    </div>
  );
}

export function AccountSecurityCard() {
  const [manualKey, setManualKey] = useState<string | null>(null);
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [status, setStatus] = useState<{ kind: "info" | "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function startEnrollment() {
    setBusy(true);
    setStatus(null);
    try {
      const data = await authService.enrollMfa();
      setManualKey(data.manualKey);
      setOtpauthUri(data.otpauthUri);
    } catch (error) {
      setStatus({ kind: "error", text: errorMessage(error, "Could not start MFA enrollment.") });
    } finally {
      setBusy(false);
    }
  }

  async function activate() {
    if (!code.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const data = await authService.activateMfa(code.trim());
      setRecoveryCodes(data.recoveryCodes);
      setManualKey(null);
      setOtpauthUri(null);
      setCode("");
      setStatus({ kind: "success", text: "TOTP MFA activated. Save your single-use recovery codes now." });
    } catch (error) {
      setStatus({ kind: "error", text: errorMessage(error, "Invalid authenticator code.") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <SurfacePanel className="max-w-2xl">
      <SurfacePanelHeader
        title="Account security & TOTP MFA"
        description="Protect privileged operations with an authenticator app and single-use recovery codes."
        icon={<ShieldCheck aria-hidden="true" />}
        badge={
          recoveryCodes ? (
            <StatusBadge tone="success" dot>Active</StatusBadge>
          ) : undefined
        }
      />
      <SurfacePanelBody className="grid gap-4">
        {status && (
          <Alert variant={status.kind === "error" ? "destructive" : "default"}>
            <AlertDescription className="flex items-center gap-2">
              {status.kind === "success" && <CheckCircle2 className="size-4 text-[var(--status-success-fg)]" aria-hidden="true" />}
              <span>{status.text}</span>
            </AlertDescription>
          </Alert>
        )}
        {!otpauthUri && !recoveryCodes && (
          <div>
            <Button type="button" size="sm" disabled={busy} onClick={() => void startEnrollment()}>
              <KeyRound className="mr-1.5 size-3.5" aria-hidden="true" />
              Set up authenticator MFA
            </Button>
          </div>
        )}
        {otpauthUri && (
          <div className="grid gap-4 rounded-xl border border-border/80 bg-muted/30 p-4">
            <div className="w-fit rounded-xl border bg-white p-2.5 shadow-xs">
              <QRCodeSVG value={otpauthUri} size={160} />
            </div>
            {manualKey && (
              <p className="font-mono text-xs break-all text-muted-foreground">
                Manual key: <span className="text-foreground">{manualKey}</span>
              </p>
            )}
            <div className="flex max-w-xs items-center gap-2">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit code"
                inputMode="numeric"
                aria-label="6-digit authenticator code"
              />
              <Button type="button" size="sm" disabled={busy} onClick={() => void activate()}>
                Activate
              </Button>
            </div>
          </div>
        )}
        {recoveryCodes && (
          <div className="grid gap-3 rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4">
            <p className="text-xs font-semibold text-foreground">
              Single-use recovery codes (shown once)
            </p>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-xs text-foreground">
              {recoveryCodes.map((rc) => (
                <span key={rc} className="rounded-md border border-border/60 bg-card/80 px-2.5 py-1">
                  {rc}
                </span>
              ))}
            </div>
            <div>
              <Button type="button" size="sm" variant="outline" onClick={() => setRecoveryCodes(null)}>
                I have saved these codes
              </Button>
            </div>
          </div>
        )}
      </SurfacePanelBody>
    </SurfacePanel>
  );
}
