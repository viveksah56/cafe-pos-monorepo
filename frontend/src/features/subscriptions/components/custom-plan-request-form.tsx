import { useState } from "react";
import { Link } from "react-router-dom";
import { Send } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupInput, InputGroupTextarea } from "@/components/ui/input-group";
import type { Session } from "@/features/auth/types/session.types";
import { errorMessage } from "@/lib/api";
import { useSubscriptionAction } from "../hooks/use-subscriptions";

export function CustomPlanRequestForm({
  session,
  defaultNote = "",
  onSubmitted,
}: {
  session?: Session;
  defaultNote?: string;
  onSubmitted?: () => void;
}) {
  const [contactEmail, setContactEmail] = useState("");
  const [outlets, setOutlets] = useState("10");
  const [staff, setStaff] = useState("80");
  const [notes, setNotes] = useState(defaultNote);
  const [submitted, setSubmitted] = useState(false);

  const action = useSubscriptionAction(
    session ?? {
      userSlug: "",
      businessSlug: "",
      businessName: "",
      roleSlug: "",
      permissions: [],
      outlets: [],
      activeOutletSlug: null,
      email: "",
      name: "",
      mfaEnabled: false,
    } as unknown as Session,
  );

  const canSubmitDirect = Boolean(session && session.roleSlug === "role-owner" && session.businessSlug);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmitDirect || !session) return;
    await action.mutateAsync({
      path: `/businesses/${session.businessSlug}/custom-plan-requests`,
      body: {
        contactEmail: contactEmail.trim() || undefined,
        requestedOutlets: Number(outlets) || undefined,
        requestedStaff: Number(staff) || undefined,
        requestedFeatures: [],
        notes: notes.trim(),
      },
    });
    setSubmitted(true);
    onSubmitted?.();
  }

  return (
    <Card className="border-border/80">
      <CardHeader>
        <CardTitle className="text-base">Need a custom or enterprise plan?</CardTitle>
        <CardDescription>
          Tell us about your outlets, team size, and custom rollout requirements. Platform administrators can prepare a private, business-specific quotation.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {submitted && (
          <Alert className="mb-4">
            <AlertDescription>
              Custom plan request submitted. You can track quotation offers in your Subscription page.
            </AlertDescription>
          </Alert>
        )}
        {action.error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{errorMessage(action.error, "Could not submit custom plan request.")}</AlertDescription>
          </Alert>
        )}

        {!canSubmitDirect ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border/70 bg-muted/30 p-4">
            <p className="text-xs text-muted-foreground">
              Sign in as a café owner to submit a tailored quotation request directly to the platform team.
            </p>
            <Link to="/sign-in" className={buttonVariants({ size: "sm" })}>Sign in to request quote</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="cpr-email">Contact email</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="cpr-email"
                    type="email"
                    placeholder="owner@yourcafe.com"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                  />
                </InputGroup>
              </Field>
              <Field>
                <FieldLabel htmlFor="cpr-outlets">Estimated outlets</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="cpr-outlets"
                    type="number"
                    min={1}
                    value={outlets}
                    onChange={(e) => setOutlets(e.target.value)}
                  />
                </InputGroup>
              </Field>
              <Field>
                <FieldLabel htmlFor="cpr-staff">Estimated staff</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="cpr-staff"
                    type="number"
                    min={1}
                    value={staff}
                    onChange={(e) => setStaff(e.target.value)}
                  />
                </InputGroup>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="cpr-notes">Requirements & rollout notes</FieldLabel>
              <InputGroup>
                <InputGroupTextarea
                  id="cpr-notes"
                  rows={3}
                  required
                  placeholder="Describe multi-branch needs, custom branding, integrations, or billing terms..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </InputGroup>
            </Field>
            <div>
              <Button type="submit" disabled={action.isPending || notes.trim().length < 5}>
                <Send className="mr-1.5 size-4" />
                {action.isPending ? "Submitting..." : "Submit custom plan request"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
