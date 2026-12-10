import { ExternalLayout } from "@/components/common/external-layout";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, KeyRound } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { SurfacePanel, SurfacePanelBody, SurfacePanelHeader } from "@/components/common/surface-panel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { TextField } from "@/components/dialogs/operation-dialog";
import { errorMessage } from "@/lib/api";
import { staffService } from "@/features/staff/api/staff.api";

export function RedeemStaff({ invitation }: { invitation: boolean }) {
  const title = invitation ? "Accept staff invitation" : "Reset password";
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "");
  const [error, setError] = useState("");
  const redeem = useMutation({
    mutationFn: (body: Record<string, string>) => staffService.redeemToken(invitation, body),
  });

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const access = String(fields.get("token") ?? token).trim();
    const password = String(fields.get("password"));
    if (password !== fields.get("confirm")) {
      setError("The passwords must match.");
      return;
    }
    setError("");
    redeem.mutate(
      invitation
        ? { inviteToken: access, displayName: String(fields.get("name")), password }
        : { resetToken: access, newPassword: password },
    );
  }

  return (
    <ExternalLayout className="content-center" showThemeToggle>
      <SurfacePanel className="w-full max-w-md">
        <SurfacePanelHeader
          title={title}
          description={
            invitation
              ? "Set your display name and password to activate your staff account."
              : "Choose a new password for your Cafe Pos account."
          }
          icon={<KeyRound aria-hidden />}
          badge={
            redeem.isSuccess ? (
              <StatusBadge tone="success" dot>Completed</StatusBadge>
            ) : undefined
          }
        />
        <SurfacePanelBody>
          {redeem.isSuccess ? (
            <div className="grid gap-4">
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-3.5 text-sm text-foreground"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--status-success-fg)]" aria-hidden="true" />
                <span>
                  {invitation ? "Your staff account is ready." : "Your password has been updated."}
                </span>
              </div>
              <Link to="/sign-in" className={buttonVariants({ className: "w-full" })}>
                Continue to sign-in
              </Link>
            </div>
          ) : (
            <form className="grid gap-4" onSubmit={submit}>
              <fieldset className="grid gap-4" disabled={redeem.isPending}>
                {!token && <TextField name="token" label={invitation ? "Invitation code" : "Reset code"} />}
                {invitation && <TextField name="name" label="Display name" maxLength={160} />}
                <TextField name="password" label="New password" type="password" />
                <TextField name="confirm" label="Confirm password" type="password" />
              </fieldset>
              <p className="text-xs text-muted-foreground">Use at least 12 characters.</p>
              {(error || redeem.isError) && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {error || errorMessage(redeem.error, "Could not confirm the account change.")}
                  </AlertDescription>
                </Alert>
              )}
              <Button type="submit" disabled={redeem.isPending} className="w-full">
                {redeem.isPending ? "Saving…" : title}
              </Button>
              <Link to="/sign-in" className="text-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
                Back to sign-in
              </Link>
            </form>
          )}
        </SurfacePanelBody>
      </SurfacePanel>
    </ExternalLayout>
  );
}
