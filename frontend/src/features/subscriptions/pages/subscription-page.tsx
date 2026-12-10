import { PlanUsageCard } from "@/features/subscriptions/components/entitlement-controls";
import { useState } from "react";
import { Link } from "react-router-dom";
import { CreditCard } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { OperationDialog } from "@/components/dialogs/operation-dialog";
import { RecordsTable } from "@/components/data-table/records-table";
import type { Session } from "@/features/auth/types/session.types";
import { money } from "@/lib/money";
import { errorMessage } from "@/lib/api";
import { subscriptionAccountPath } from "../api/subscriptions.api";
import { useEntitlements } from "../hooks/use-entitlements";
import { usePublicPlans, useSubscriptionAction, useSubscriptionPage, useSubscriptionRead } from "../hooks/use-subscriptions";
import { CustomPlanRequestForm } from "../components/custom-plan-request-form";
import {
  displayDate, statusLabel, subscriptionActions,
  type CustomPlanOffer, type CustomPlanRequest, type SubscriptionAccount, type SubscriptionEvent,
  type SubscriptionInvoice, type SubscriptionPayment,
} from "../types/subscription.types";

export function SubscriptionPage({ session }: { session: Session }) {
  const path = subscriptionAccountPath(session.businessSlug);
  const account = useSubscriptionRead<SubscriptionAccount>(path, session);
  const customOffers = useSubscriptionRead<{ offers: CustomPlanOffer[]; requests: CustomPlanRequest[] }>(
    `/businesses/${session.businessSlug}/custom-plan-offers`,
    session,
  );
  const plans = usePublicPlans();
  const command = useSubscriptionAction<{ invoice?: SubscriptionInvoice }>(session);
  const [priceSlug, setPriceSlug] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [message, setMessage] = useState("");
  const current = account.data?.subscription;
  const entitlements = useEntitlements(session);
  const displayedStatus = entitlements.data?.access === "expired" ? "expired" : current?.subscriptionStatus;
  const actions = subscriptionActions(current?.subscriptionStatus);
  const choices = [
    ...(plans.data?.pages.flatMap(page => page.rows) ?? []),
    ...(customOffers.data?.offers
      .filter(offer => offer.status === "accepted")
      .map(offer => offer.plan) ?? []),
  ].flatMap(plan => (plan.versions[0]?.prices ?? []).map(price => ({
    ...price, name: plan.name, trialDays: plan.versions[0]!.trialDays,
  })));
  const price = choices.find(choice => choice.slug === priceSlug);
  const purchasePrice = price?.slug ?? current?.nextPrice?.slug ?? current?.price.slug;

  function submit(action: string, body: object = {}) {
    setMessage("");
    command.mutate({ path: path + "/" + action, body }, { onSuccess: result => {
      if (action === "cancel") setShowCancel(false);
      setMessage(result.invoice ? `Invoice ${result.invoice.invoiceNumber} prepared.` : "Subscription updated.");
    } });
  }

  return <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
    <PageHeader
      title="Subscription"
      subtitle="Manage your active plan, billing cycle, usage quotas, and custom offers."
      icon={<CreditCard aria-hidden />}
    />
    {account.isPending && <Skeleton className="h-28 rounded-xl" role="status" aria-label="Loading subscription" />}
    {account.isError && <ErrorState title="Could not load subscription" message={errorMessage(account.error, "Could not load the subscription.")} onRetry={() => void account.refetch()} />}
    {account.data && <>
      <Card>
        <CardHeader><CardTitle>{current?.price.planName ?? "Choose a plan"}</CardTitle></CardHeader>
        <CardContent className="grid gap-3">
          {current ? <>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className="capitalize">{statusLabel(displayedStatus ?? current.subscriptionStatus)}</Badge>
              <span>{money(current.price.amountMinor)} · {current.price.interval} · version {current.price.version}</span>
            </div>
            <dl className="grid gap-2 text-sm sm:grid-cols-3">
              <div><dt className="text-muted-foreground">Trial ends</dt><dd>{displayDate(current.trialEndsAt)}</dd></div>
              <div><dt className="text-muted-foreground">Billing period</dt><dd>{displayDate(current.currentPeriodStart)} – {displayDate(current.currentPeriodEnd)}</dd></div>
              <div><dt className="text-muted-foreground">Grace ends</dt><dd>{displayDate(current.graceEndsAt)}</dd></div>
            </dl>
            {current.nextPrice && <p className="text-sm">Next plan {current.nextPrice.planName} · {current.nextPrice.interval}</p>}
            {current.cancelAtPeriodEnd && <p className="text-sm">Cancellation is scheduled for the end of the current term.</p>}
          </> : <p className="text-sm text-muted-foreground">This business has no subscription.</p>}
          {!account.data.checkoutAvailable && <p className="text-sm text-muted-foreground">Online payment is unavailable until a platform provider is approved.</p>}
        </CardContent>
      </Card>
      {(actions.canSelect || actions.canChange) && <Card>
        <CardHeader><CardTitle>Plans and billing intervals</CardTitle></CardHeader>
        <CardContent className="grid gap-3">
          {plans.isError && <p role="alert">Could not load published plans.</p>}
          <Field>
            <FieldLabel htmlFor="subscription-price">Plan price</FieldLabel>
            <NativeSelect id="subscription-price" value={priceSlug} onChange={event => setPriceSlug(event.target.value)}>
              <NativeSelectOption value="">Select a plan price</NativeSelectOption>
              {choices.map(choice => <NativeSelectOption key={choice.slug} value={choice.slug}>
                {choice.name} · {choice.interval} · {money(choice.amountMinor)}
              </NativeSelectOption>)}
            </NativeSelect>
          </Field>
          {plans.hasNextPage && <Button variant="outline" className="w-fit" disabled={plans.isFetchingNextPage}
            onClick={() => void plans.fetchNextPage()}>More plans</Button>}
          {(current == null || current.subscriptionStatus === "pending") && !current?.trialUsed && (price?.trialDays ?? 0) > 0 &&
            <Button className="w-fit" disabled={command.isPending} onClick={() => submit("trial", { priceSlug })}>Start trial</Button>}
          {actions.canChange && !current?.cancelAtPeriodEnd && price && <Button variant="outline" className="w-fit" disabled={command.isPending}
            onClick={() => submit("change-plan", { priceSlug })}>Schedule plan change</Button>}
          <Link to="/pricing" className={buttonVariants({ variant: "link", className: "w-fit" })}>Compare published plans</Link>
        </CardContent>
      </Card>}
      <div className="flex flex-wrap gap-2">
        {actions.canBuy && !current?.cancelAtPeriodEnd && account.data.invoicePolicyAvailable && purchasePrice &&
          <Button disabled={command.isPending || (current?.subscriptionStatus === "trialing" && !!price && purchasePrice !== (current.nextPrice?.slug ?? current.price.slug))}
            onClick={() => submit("checkout", { priceSlug: purchasePrice })}>Prepare subscription invoice</Button>}
        {actions.canRenew && account.data.invoicePolicyAvailable && <Button disabled={command.isPending} onClick={() => submit("renew")}>Prepare renewal invoice</Button>}
        {actions.canCancel && !current?.cancelAtPeriodEnd && <Button variant="outline" disabled={command.isPending}
          onClick={() => { command.reset(); setShowCancel(true); }}>Cancel subscription</Button>}
      </div>
      {message && <p role="status" className="text-sm">{message}</p>}
      {command.isError && !showCancel && <Alert variant="destructive"><AlertDescription>
        {errorMessage(command.error, "Could not update your subscription.")}
      </AlertDescription></Alert>}
      {showCancel && <OperationDialog title="Cancel subscription" open pending={command.isPending}
        description="An active subscription or trial ends at its term boundary. An unpaid term can be closed when its payment is settled or unstarted."
        confirm="Confirm cancellation" error={command.isError ? errorMessage(command.error, "Could not cancel the subscription.") : undefined}
        onOpenChange={open => { if (!open) setShowCancel(false); }} submit={() => submit("cancel")} />}
      <PlanUsageCard session={session} />
      {(customOffers.data?.offers.length ?? 0) > 0 && (
        <Card>
          <CardHeader><CardTitle>Private custom plan offers</CardTitle></CardHeader>
          <CardContent className="grid gap-3">
            {customOffers.data!.offers.map((offer) => (
              <div key={offer.slug} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 p-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{offer.plan.name}</span>
                    <Badge variant="outline" className="capitalize">{offer.status}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {(offer.plan.versions[0]?.prices ?? []).map((p) => `${p.interval}: ${money(p.amountMinor)}`).join(" · ")}
                    {offer.expiresAt ? ` · Expires ${displayDate(offer.expiresAt)}` : ""}
                  </p>
                  {offer.notes && <p className="text-xs text-muted-foreground">{offer.notes}</p>}
                </div>
                {offer.status === "offered" && (
                  <Button
                    size="sm"
                    disabled={command.isPending}
                    onClick={() =>
                      command.mutate(
                        { path: `/businesses/${session.businessSlug}/custom-plan-offers/${offer.slug}/accept`, body: {} },
                        { onSuccess: () => setMessage(`Accepted custom plan offer ${offer.plan.name}.`) },
                      )
                    }
                  >
                    Accept offer
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      <CustomPlanRequestForm session={session} />
      <SubscriptionHistory session={session} path={path} />
    </>}
  </div>;
}

function SubscriptionHistory({ session, path }: { session: Session; path: string }) {
  const invoices = useSubscriptionPage<SubscriptionInvoice>(path + "/invoices", session);
  const payments = useSubscriptionPage<SubscriptionPayment>(path + "/payments", session);
  const events = useSubscriptionPage<SubscriptionEvent>(path + "/events", session);
  return <div className="grid gap-4">
    {(invoices.isError || payments.isError || events.isError) && <p role="alert">Some subscription history could not be loaded.</p>}
    <RecordsTable title="Subscription invoices" rows={invoices.data?.pages.flatMap(page => page.rows) ?? []} rowKey={row => row.slug} empty="No subscription invoices."
      columns={[
        { accessorKey: "invoiceNumber", header: "Invoice" }, { accessorKey: "status", header: "Status" },
        { accessorKey: "totalMinor", header: "Total", cell: ({ row }) => money(row.original.totalMinor) },
        { accessorKey: "taxMinor", header: "Tax", cell: ({ row }) => money(row.original.taxMinor) },
        { accessorKey: "dueAt", header: "Due", cell: ({ row }) => displayDate(row.original.dueAt) },
        { accessorKey: "receiptNumber", header: "Receipt" },
      ]} />
    {invoices.hasNextPage && <Button variant="outline" className="w-fit" disabled={invoices.isFetchingNextPage} onClick={() => void invoices.fetchNextPage()}>More invoices</Button>}
    <RecordsTable title="Subscription payments" rows={payments.data?.pages.flatMap(page => page.rows) ?? []} rowKey={row => row.slug} empty="No subscription payments."
      columns={[
        { accessorKey: "provider", header: "Provider" }, { accessorKey: "status", header: "Status" },
        { accessorKey: "amountMinor", header: "Amount", cell: ({ row }) => money(row.original.amountMinor) },
        { accessorKey: "providerReference", header: "Provider reference" },
        { accessorKey: "reviewReason", header: "Review reason", cell: ({ row }) => row.original.reviewReason ? statusLabel(row.original.reviewReason) : "—" },
      ]} />
    {payments.hasNextPage && <Button variant="outline" className="w-fit" disabled={payments.isFetchingNextPage} onClick={() => void payments.fetchNextPage()}>More payments</Button>}
    <RecordsTable title="Subscription activity" rows={events.data?.pages.flatMap(page => page.rows) ?? []} rowKey={row => row.slug} empty="No subscription activity."
      columns={[
        { accessorKey: "event", header: "Event", cell: ({ row }) => statusLabel(row.original.event) },
        { accessorKey: "status", header: "Status", cell: ({ row }) => statusLabel(row.original.status) },
        { accessorKey: "createdAt", header: "Date", cell: ({ row }) => displayDate(row.original.createdAt) },
      ]} />
    {events.hasNextPage && <Button variant="outline" className="w-fit" disabled={events.isFetchingNextPage} onClick={() => void events.fetchNextPage()}>More activity</Button>}
  </div>;
}
