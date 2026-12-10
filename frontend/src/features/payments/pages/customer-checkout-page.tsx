import { ExternalLayout } from "@/components/common/external-layout";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { CreditCard, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { SurfacePanel, SurfacePanelBody, SurfacePanelHeader } from "@/components/common/surface-panel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { money } from "@/lib/money";
import { errorMessage } from "@/lib/api";
import { paymentService } from "@/features/payments/api/payments.api";

export function CustomerCheckoutPage() {
  const token = useLocation().hash.slice(1);
  const sentToken = useRef<string | undefined>(undefined);
  const [submittedToken, setSubmittedToken] = useState<string>();
  const query = useQuery({
    queryKey: ["customer-checkout", token],
    queryFn: ({ signal }) => paymentService.getCustomerCheckout(token, signal),
    enabled: Boolean(token),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
  });
  const checkout = query.data;

  return (
    <ExternalLayout className="content-center" showThemeToggle>
      <PageHeader
        title="Pay your café bill"
        subtitle="Review the due amount below and continue to complete your payment."
        icon={<CreditCard aria-hidden />}
      />
      <SurfacePanel>
        <SurfacePanelHeader
          title="eSewa checkout"
          icon={<ShieldCheck aria-hidden />}
          badge={
            checkout?.kind === "form" && checkout.mode === "sandbox" ? (
              <StatusBadge tone="warning" dot>Sandbox payment</StatusBadge>
            ) : undefined
          }
        />
        <SurfacePanelBody className="grid gap-4">
          {!token && (
            <Alert variant="destructive">
              <AlertDescription>Scan the payment QR code from the cashier.</AlertDescription>
            </Alert>
          )}
          {token && query.isPending && (
            <Skeleton className="h-28 rounded-xl" role="status" aria-label="Loading payment amount" />
          )}
          {query.isError && (
            <Alert variant="destructive">
              <AlertDescription>
                {errorMessage(query.error, "Could not load the payment. Ask the cashier for help.")}
              </AlertDescription>
            </Alert>
          )}
          {checkout?.kind === "form" && !query.isError && (
            <>
              <div className="rounded-xl border border-border/80 bg-muted/40 p-4">
                <p className="text-xs font-medium text-muted-foreground">Amount due</p>
                <p className="mt-1 font-mono text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                  {money(checkout.amountPaisa)}
                </p>
              </div>
              <form
                action={checkout.action}
                method="post"
                className="grid gap-3"
                onSubmit={(event) => {
                  if (sentToken.current === token) {
                    event.preventDefault();
                  } else if (Date.parse(checkout.expiresAt) <= Date.now()) {
                    event.preventDefault();
                    void query.refetch();
                  } else {
                    sentToken.current = token;
                    setSubmittedToken(token);
                  }
                }}
              >
                {Object.entries(checkout.fields).map(([name, value]) => (
                  <input key={name} type="hidden" name={name} value={value} />
                ))}
                <Button type="submit" size="lg" className="w-full" disabled={query.isFetching || submittedToken === token}>
                  Continue to eSewa
                </Button>
              </form>
            </>
          )}
        </SurfacePanelBody>
      </SurfacePanel>
    </ExternalLayout>
  );
}
