import { useMemo, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  FileText,
  Layers,
  Lock,
  Plus,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge } from "@/components/data-display/status-badge";
import { RecordsTable } from "@/components/data-table/records-table";
import { OperationDialog, TextField } from "@/components/dialogs/operation-dialog";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/feedback/state-views";
import { FilterBar, SearchInput } from "@/components/forms/form-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Session } from "@/features/auth/types/session.types";
import { PricingCard } from "@/features/subscriptions/components/pricing-card";
import {
  useSubscriptionAction,
  useSubscriptionPage,
  useSubscriptionRead,
} from "@/features/subscriptions/hooks/use-subscriptions";
import {
  displayDate,
  formatPlatformMinor,
  statusLabel,
  subscriptionStatuses,
  type CustomPlanRequest,
  type Interval,
  type Subscription,
  type SubscriptionPlan,
  type SubscriptionRevenue,
} from "@/features/subscriptions/types/subscription.types";
import { errorMessage } from "@/lib/api";
import { money } from "@/lib/money";
import { PlanBuilderDialog, type PlanBuilderMode } from "../subscriptions/components/plan-builder-dialog";

type Mode = "plans" | "requests" | "subscribers" | "revenue";
const plansPath = "/platform/subscription-plans";
const subscriberPath = "/platform/subscriptions";

export function SubscriptionAdminPage({ session }: { session: Session }) {
  const [mode, setMode] = useState<Mode>("plans");
  const [builderMode, setBuilderMode] = useState<PlanBuilderMode | null>(null);

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="Platform Billing · Commercial Catalog"
          title="Platform Subscriptions"
          subtitle="Design dynamic SaaS tiers, manage private custom quotations, and monitor subscriber billing."
          icon={<CreditCard className="size-5" />}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setBuilderMode({ kind: "custom" })}>
                <Sparkles className="mr-1.5 size-4" />
                Create custom plan
              </Button>
              <Button onClick={() => setBuilderMode({ kind: "create" })}>
                <Plus className="mr-1.5 size-4" />
                Create subscription plan
              </Button>
            </div>
          }
        />

        <Tabs value={mode} onValueChange={(value) => setMode(value as Mode)} className="flex-col">
          <TabsList className="w-fit max-w-full">
            <TabsTrigger value="plans">Plans catalog</TabsTrigger>
            <TabsTrigger value="requests">Custom requests</TabsTrigger>
            <TabsTrigger value="subscribers">Subscribers</TabsTrigger>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
          </TabsList>

          <TabsContent value="plans" className="pt-2">
            {mode === "plans" && (
              <PlanManagement session={session} onOpenBuilder={setBuilderMode} />
            )}
          </TabsContent>
          <TabsContent value="requests" className="pt-2">
            {mode === "requests" && (
              <CustomRequestsPanel session={session} onOpenBuilder={setBuilderMode} />
            )}
          </TabsContent>
          <TabsContent value="subscribers" className="pt-2">
            {mode === "subscribers" && <Subscribers session={session} />}
          </TabsContent>
          <TabsContent value="revenue" className="pt-2">
            {mode === "revenue" && <SubscriptionRevenuePanel session={session} />}
          </TabsContent>
        </Tabs>

        {builderMode && (
          <PlanBuilderDialog
            key={`${builderMode.kind}-${"plan" in builderMode ? builderMode.plan.slug : "requestSlug" in builderMode ? (builderMode.requestSlug ?? "custom") : "new"}`}
            session={session}
            mode={builderMode}
            open={Boolean(builderMode)}
            onOpenChange={(open) => {
              if (!open) setBuilderMode(null);
            }}
          />
        )}
      </div>
    </div>
  );
}

function PlanManagement({
  session,
  onOpenBuilder,
}: {
  session: Session;
  onOpenBuilder: (mode: PlanBuilderMode) => void;
}) {
  const plans = useSubscriptionPage<SubscriptionPlan>(plansPath, session);
  const requests = useSubscriptionRead<CustomPlanRequest[]>("/platform/custom-plan-requests", session);
  const command = useSubscriptionAction(session);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [visibilityFilter, setVisibilityFilter] = useState("all");
  const [previewPlan, setPreviewPlan] = useState<SubscriptionPlan | null>(null);
  const [previewInterval, setPreviewInterval] = useState<Interval>("monthly");
  const [duplicateSource, setDuplicateSource] = useState<SubscriptionPlan | null>(null);
  const [dupSlug, setDupSlug] = useState("");
  const [dupName, setDupName] = useState("");
  const [dupError, setDupError] = useState("");

  const allPlans = useMemo(
    () =>
      (plans.data?.pages.flatMap((p) => p.rows) ?? []).sort(
        (a, b) => (a.displayOrder ?? 100) - (b.displayOrder ?? 100),
      ),
    [plans.data],
  );

  const stats = useMemo(() => {
    let published = 0;
    let draft = 0;
    let archived = 0;
    let totalSubscribers = 0;
    for (const p of allPlans) {
      const s = p.status ?? (p.active ? "published" : "draft");
      if (s === "published") published += 1;
      else if (s === "draft") draft += 1;
      else archived += 1;
      totalSubscribers += p.subscribedCount ?? 0;
    }
    const pendingRequests = (requests.data ?? []).filter((r) =>
      ["submitted", "under_review"].includes(r.status),
    ).length;
    return { total: allPlans.length, published, draft, archived, totalSubscribers, pendingRequests };
  }, [allPlans, requests.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPlans.filter((p) => {
      const s = p.status ?? (p.active ? "published" : "draft");
      const v = p.visibility ?? "public";
      if (statusFilter !== "all" && s !== statusFilter) return false;
      if (visibilityFilter !== "all" && v !== visibilityFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allPlans, search, statusFilter, visibilityFilter]);

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Published Plans"
          value={stats.published}
          valueClassName="text-status-success-fg"
          icon={<CheckCircle2 className="size-4 text-status-success-fg" />}
          footer={`${stats.total} total configured tiers`}
        />
        <KpiCard
          label="Draft & Archived"
          value={`${stats.draft} / ${stats.archived}`}
          valueClassName="text-status-warning-fg"
          icon={<Layers className="size-4 text-status-warning-fg" />}
          footer="Drafts support live preview before publish"
        />
        <KpiCard
          label="Active Subscribers"
          value={stats.totalSubscribers}
          icon={<Users className="size-4 text-primary" />}
          footer="Businesses on contracted plan versions"
        />
        <KpiCard
          label="Pending Custom Quotes"
          value={stats.pendingRequests}
          icon={<FileText className="size-4 text-primary" />}
          footer="Customer-requested bespoke plans"
        />
      </div>

      <FilterBar
        actions={
          <span className="font-mono text-xs text-muted-foreground">
            Showing {filtered.length} of {allPlans.length} plans
          </span>
        }
      >
        <SearchInput value={search} onChange={setSearch} placeholder="Search plan name or slug..." />
        <NativeSelect
          aria-label="Filter by plan status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <NativeSelectOption value="all">All statuses</NativeSelectOption>
          <NativeSelectOption value="published">Published</NativeSelectOption>
          <NativeSelectOption value="draft">Draft</NativeSelectOption>
          <NativeSelectOption value="archived">Archived</NativeSelectOption>
        </NativeSelect>
        <NativeSelect
          aria-label="Filter by visibility"
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value)}
        >
          <NativeSelectOption value="all">All visibility</NativeSelectOption>
          <NativeSelectOption value="public">Public catalog</NativeSelectOption>
          <NativeSelectOption value="private">Private / Custom</NativeSelectOption>
        </NativeSelect>
      </FilterBar>

      {command.isError && (
        <ErrorState message={errorMessage(command.error, "Could not update subscription plan.")} />
      )}

      {plans.isPending ? (
        <LoadingSkeleton rows={4} label="Loading subscription plans" />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching subscription plans"
          description="Adjust your search or filters, or create a new dynamic plan."
          action={
            <Button size="sm" onClick={() => onOpenBuilder({ kind: "create" })}>
              <Plus className="mr-1.5 size-4" /> Create subscription plan
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((plan) => {
            const status = plan.status ?? (plan.active ? "published" : "draft");
            const latest = plan.versions[0];
            const monthly = latest?.prices.find((p) => p.interval === "monthly");
            const yearly = latest?.prices.find((p) => p.interval === "yearly");
            const featureCount =
              latest?.features.filter((f) => !f.key.startsWith("max_") && f.enabled).length ?? 0;
            const tone =
              status === "published" ? "success" : status === "draft" ? "warning" : "neutral";

            return (
              <Card
                key={plan.slug}
                className={`flex flex-col justify-between transition-colors ${
                  plan.isRecommended ? "border-primary/60 ring-1 ring-primary/25" : "border-border/80"
                }`}
              >
                <CardHeader className="space-y-2.5 pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <CardTitle className="truncate font-display text-base font-bold">
                          {plan.name}
                        </CardTitle>
                        {plan.isRecommended && (
                          <Badge variant="default" className="text-[10px]">
                            {plan.badgeLabel || "Recommended"}
                          </Badge>
                        )}
                      </div>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {plan.slug} · v{latest?.version ?? 0}
                      </p>
                    </div>
                    <StatusBadge tone={tone} label={status} />
                  </div>

                  <CardDescription className="line-clamp-2 min-h-8 text-xs">
                    {plan.description}
                  </CardDescription>

                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border/60 pt-2.5">
                    <div className="font-mono text-lg font-bold tabular-nums">
                      {plan.isQuoteBased
                        ? "Custom Quote"
                        : monthly
                          ? `${money(monthly.amountMinor)}/mo`
                          : "—"}
                    </div>
                    {yearly && !plan.isQuoteBased && (
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {money(yearly.amountMinor)}/yr
                      </span>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-2.5 pt-0 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline" className="capitalize">
                      {plan.planType ?? "standard"}
                    </Badge>
                    <Badge variant="secondary" className="gap-1 capitalize">
                      {plan.visibility === "private" && <Lock className="size-3" />}
                      {plan.visibility ?? "public"}
                    </Badge>
                    <Badge variant="outline">{featureCount} features</Badge>
                    <Badge variant="outline" className="font-mono">
                      {plan.subscribedCount ?? 0} active
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Trial: {latest?.trialDays ?? 0}d · Grace: {latest?.graceDays ?? 0}d · Support:{" "}
                    <span className="capitalize">{plan.supportLevel ?? "standard"}</span>
                  </p>
                </CardContent>

                <CardFooter className="flex flex-wrap items-center justify-between gap-1.5 border-t border-border/60 pt-3">
                  <div className="flex flex-wrap gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPreviewPlan(plan)}
                      title="Live preview"
                    >
                      <Eye className="mr-1 size-3.5" /> Preview
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenBuilder({ kind: "edit", plan })}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenBuilder({ kind: "version", plan })}
                    >
                      New version
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      title="Duplicate as draft"
                      onClick={() => {
                        setDuplicateSource(plan);
                        setDupSlug(`${plan.slug}-copy`);
                        setDupName(`${plan.name} Copy`);
                        setDupError("");
                      }}
                    >
                      <Copy className="size-3.5" />
                    </Button>
                  </div>
                  <div className="flex gap-1">
                    {status !== "published" ? (
                      <Button
                        size="sm"
                        disabled={command.isPending}
                        onClick={() =>
                          command.mutate({ path: `${plansPath}/${plan.slug}/publish`, body: {} })
                        }
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={command.isPending}
                        onClick={() =>
                          command.mutate({ path: `${plansPath}/${plan.slug}/unpublish`, body: {} })
                        }
                      >
                        Unpublish
                      </Button>
                    )}
                    {status !== "archived" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Archive plan"
                        disabled={command.isPending}
                        onClick={() =>
                          command.mutate({ path: `${plansPath}/${plan.slug}/archive`, body: {} })
                        }
                      >
                        <Archive className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {previewPlan && (
        <Dialog
          open={Boolean(previewPlan)}
          onOpenChange={(open) => {
            if (!open) setPreviewPlan(null);
          }}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Live plan preview: {previewPlan.name}</DialogTitle>
            </DialogHeader>
            <Tabs value={previewInterval} onValueChange={(v) => setPreviewInterval(v as Interval)}>
              <TabsList className="w-fit">
                <TabsTrigger value="monthly">Monthly</TabsTrigger>
                <TabsTrigger value="quarterly">Quarterly</TabsTrigger>
                <TabsTrigger value="yearly">Yearly</TabsTrigger>
              </TabsList>
            </Tabs>
            <PricingCard plan={previewPlan} interval={previewInterval} isPreview />
          </DialogContent>
        </Dialog>
      )}

      {duplicateSource && (
        <OperationDialog
          title={`Duplicate ${duplicateSource.name}`}
          description="Create a new draft copy with all prices, features, and resource limits."
          open
          pending={command.isPending}
          confirm="Duplicate as draft"
          error={dupError}
          onOpenChange={(open) => {
            if (!open) setDuplicateSource(null);
          }}
          submit={(form) => {
            const nextSlug = String(form.get("newSlug") ?? "").trim();
            const nextName = String(form.get("newName") ?? "").trim();
            command.mutate(
              {
                path: `${plansPath}/${duplicateSource.slug}/duplicate`,
                body: { newSlug: nextSlug, name: nextName || undefined },
              },
              {
                onSuccess: () => setDuplicateSource(null),
                onError: (err) => setDupError(errorMessage(err, "Could not duplicate plan.")),
              },
            );
          }}
        >
          <TextField name="newSlug" label="New plan slug" defaultValue={dupSlug} required />
          <TextField name="newName" label="New plan name" defaultValue={dupName} />
        </OperationDialog>
      )}
    </div>
  );
}

function CustomRequestsPanel({
  session,
  onOpenBuilder,
}: {
  session: Session;
  onOpenBuilder: (mode: PlanBuilderMode) => void;
}) {
  const requests = useSubscriptionRead<CustomPlanRequest[]>("/platform/custom-plan-requests", session);
  const command = useSubscriptionAction(session);

  return (
    <div className="grid gap-4">
      {requests.isError && (
        <ErrorState message={errorMessage(requests.error, "Could not load custom plan requests.")} />
      )}

      {requests.isPending ? (
        <LoadingSkeleton rows={3} label="Loading custom plan requests" />
      ) : (requests.data ?? []).length === 0 ? (
        <EmptyState
          title="No custom plan requests yet"
          description="Customer quotation requests submitted from /pricing or /app/subscription appear here."
          action={
            <Button size="sm" onClick={() => onOpenBuilder({ kind: "custom" })}>
              <Sparkles className="mr-1.5 size-4" /> Create private custom plan
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3">
          {requests.data!.map((req) => (
            <Card key={req.slug}>
              <CardContent className="flex flex-wrap items-start justify-between gap-4 pt-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{req.businessName ?? req.businessSlug}</span>
                    <StatusBadge
                      tone={
                        req.status === "accepted" || req.status === "quoted"
                          ? "success"
                          : req.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                      label={req.status}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Outlets: {req.requestedOutlets ?? "—"} · Staff: {req.requestedStaff ?? "—"} · Submitted{" "}
                    {displayDate(req.createdAt)}
                  </p>
                  <p className="text-xs">{req.notes}</p>
                </div>
                {["submitted", "under_review"].includes(req.status) && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() =>
                        onOpenBuilder({
                          kind: "custom",
                          targetBusinessSlug: req.businessSlug,
                          requestSlug: req.slug,
                          defaultOutlets: req.requestedOutlets,
                          defaultStaff: req.requestedStaff,
                        })
                      }
                    >
                      Prepare quote & assign
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={command.isPending}
                      onClick={() =>
                        command.mutate({
                          path: `/platform/custom-plan-requests/${req.slug}/reject`,
                          body: { adminNotes: "Closed by platform operator." },
                        })
                      }
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Subscribers({ session }: { session: Session }) {
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState("");
  const query = useSubscriptionPage<Subscription>(
    status ? `${subscriberPath}?status=${status}` : subscriberPath,
    session,
  );
  const detail = useSubscriptionRead<Subscription>(`${subscriberPath}/${selected}`, session, !!selected);
  const command = useSubscriptionAction(session);
  const current = detail.data;
  const [suspension, setSuspension] = useState<{ action: "suspend" | "reactivate"; slug: string } | null>(null);
  const [reasonError, setReasonError] = useState("");

  function submitSuspension(form: FormData) {
    if (!suspension) return;
    const reasonText = String(form.get("reason") ?? "").trim();
    if (reasonText.length < 2) {
      setReasonError("Enter a short reason.");
      return;
    }
    command.mutate(
      { path: `${subscriberPath}/${suspension.slug}/${suspension.action}`, body: { reason: reasonText } },
      {
        onSuccess: () => setSuspension(null),
        onError: (error) => setReasonError(errorMessage(error, "Could not update subscription status.")),
      },
    );
  }

  return (
    <div className="grid gap-4">
      <NativeSelect aria-label="Status filter" value={status} onChange={(e) => setStatus(e.target.value)}>
        <NativeSelectOption value="">All statuses</NativeSelectOption>
        {subscriptionStatuses.map((s) => (
          <NativeSelectOption key={s} value={s}>
            {statusLabel(s)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <RecordsTable<Subscription>
        title="Subscribers"
        rows={query.data?.pages.flatMap((page) => page.rows) ?? []}
        rowKey={(row) => row.slug}
        empty="No subscribers found."
        columns={[
          {
            id: "business",
            header: "Business",
            cell: ({ row }) => (
              <Button
                variant="link"
                className="h-auto p-0 font-mono text-xs"
                onClick={() => setSelected(row.original.slug)}
              >
                {row.original.businessSlug}
              </Button>
            ),
          },
          {
            id: "plan",
            header: "Plan",
            cell: ({ row }) => `${row.original.price.planName} · ${row.original.price.interval}`,
          },
          {
            id: "status",
            header: "Status",
            cell: ({ row }) => (
              <StatusBadge
                tone={
                  row.original.subscriptionStatus === "active"
                    ? "success"
                    : row.original.subscriptionStatus === "suspended" ||
                        row.original.subscriptionStatus === "expired"
                      ? "danger"
                      : "warning"
                }
                label={statusLabel(row.original.subscriptionStatus)}
              />
            ),
          },
          {
            id: "periodEnd",
            header: "Period end",
            cell: ({ row }) => displayDate(row.original.currentPeriodEnd),
          },
        ]}
      />
      {current && (
        <Card>
          <CardHeader>
            <CardTitle>{current.businessSlug}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <span>
              {current.price.planName} · {statusLabel(current.subscriptionStatus)} · trial ends{" "}
              {displayDate(current.trialEndsAt)}
            </span>
            {current.subscriptionStatus === "suspended" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setReasonError("");
                  setSuspension({ action: "reactivate", slug: current.slug });
                }}
              >
                Reactivate subscription
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setReasonError("");
                  setSuspension({ action: "suspend", slug: current.slug });
                }}
              >
                Suspend subscription
              </Button>
            )}
          </CardContent>
        </Card>
      )}
      {suspension && (
        <OperationDialog
          title={suspension.action === "suspend" ? "Suspend subscription" : "Reactivate subscription"}
          description="Record an administrative reason for this subscription status change."
          open
          pending={command.isPending}
          confirm={suspension.action === "suspend" ? "Suspend" : "Reactivate"}
          error={reasonError}
          onOpenChange={(open) => {
            if (!open) setSuspension(null);
          }}
          submit={submitSuspension}
        >
          <TextField name="reason" label="Reason" required />
        </OperationDialog>
      )}
    </div>
  );
}

function SubscriptionRevenuePanel({ session }: { session: Session }) {
  const revenue = useSubscriptionRead<SubscriptionRevenue>("/platform/subscription-revenue", session);
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {revenue.isError && (
        <ErrorState message={errorMessage(revenue.error, "Could not load revenue.")} />
      )}
      {revenue.isPending && <LoadingSkeleton rows={2} label="Loading subscription revenue" />}
      {revenue.data && (
        <>
          <KpiCard
            label="Gross Subscription Revenue"
            value={formatPlatformMinor(revenue.data.grossMinor)}
            valueClassName="text-status-success-fg"
            icon={<TrendingUp className="size-4 text-status-success-fg" />}
          />
          <KpiCard
            label="Tax Collected"
            value={formatPlatformMinor(revenue.data.taxMinor)}
            icon={<CreditCard className="size-4 text-primary" />}
          />
          <KpiCard
            label="Paid Invoices"
            value={revenue.data.paidInvoices}
            icon={<FileText className="size-4 text-primary" />}
          />
        </>
      )}
    </div>
  );
}
