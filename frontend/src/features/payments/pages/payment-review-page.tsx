import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  History,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge, type StatusTone } from "@/components/data-display/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { OperationDialog, TextField } from "@/components/dialogs/operation-dialog";
import { RecordsTable } from "@/components/data-table/records-table";
import type { Session } from "@/features/auth/types/session.types";
import { tenderLabel } from "@/features/billing/types/billing.types";
import { useCounterCommand } from "@/features/pos/hooks/use-counter";
import { errorMessage } from "@/lib/api";
import { money } from "@/lib/money";
import { attemptEndpoint } from "../api/payment-recovery.api";
import { usePaymentReview, usePaymentReviewQueue } from "../hooks/use-payment-recovery";
import {
  paymentReviewGuidance,
  paymentStatusLabels,
  readableReviewCode,
  type PaymentReviewDetails,
} from "../types/payment-recovery.types";

type Context = { session: Session; outlet: string };

function reviewStatusTone(status: string): StatusTone {
  if (status === "requires_review") return "warning";
  if (status === "verified_failed") return "danger";
  if (status === "verified_success") return "success";
  return "info";
}

function shortId(id: string): string {
  if (id.length <= 20) return id;
  return `${id.slice(0, 10)}…${id.slice(-8)}`;
}

export function PaymentReviewPage({ session, outlet }: Context) {
  const [params, setParams] = useSearchParams();
  const tender = params.get("tender") ?? undefined;
  const queue = usePaymentReviewQueue(session, outlet);
  const details = usePaymentReview(session, outlet, tender);
  const rows = queue.data?.pages.flatMap((page) => page.rows) ?? [];
  const totalReservedMinor = rows.reduce((sum, r) => sum + r.amountMinor, 0);
  const requiresReviewCount = rows.filter((r) => r.paymentStatus === "requires_review").length;

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <KpiCard label="Unresolved payments" value={rows.length} />
        <KpiCard label="Requires review" value={requiresReviewCount} />
        <KpiCard label="Reserved amount" value={money(totalReservedMinor)} />
      </div>

      <Alert className="flex flex-wrap items-center justify-between gap-3 border-status-warning-border/60 bg-status-warning-bg/40">
        <div className="flex items-center gap-2.5 text-sm text-foreground">
          <ShieldAlert className="size-4 shrink-0 text-status-warning-fg" aria-hidden="true" />
          <AlertDescription>{paymentReviewGuidance}</AlertDescription>
        </div>
        <Button
          variant="outline"
          disabled={queue.isFetching || details.isFetching}
          onClick={() => {
            void queue.refetch();
            if (tender) void details.refetch();
          }}
        >
          <RefreshCw className={`size-4 ${queue.isFetching || details.isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh status
        </Button>
      </Alert>

      {queue.isPending && <Skeleton className="h-28" role="status" aria-label="Loading payments" />}
      {queue.isError && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage(queue.error, "Could not load payments.")}</AlertDescription>
        </Alert>
      )}

      {queue.data && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-base">
              <CreditCard className="size-4 text-primary" aria-hidden="true" />
              Unresolved payments queue
            </CardTitle>
            <CardDescription>Select a payment attempt to inspect provider references and reconcile status.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <RecordsTable
              title="Unresolved payments"
              rows={rows}
              rowKey={(row) => row.slug}
              empty="No unresolved payments."
              columns={[
                {
                  accessorKey: "slug",
                  header: "Payment",
                  cell: ({ row }) => (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="link"
                            size="sm"
                            className="h-auto px-0 font-mono text-xs"
                            aria-pressed={tender === row.original.slug}
                            onClick={() => setParams({ tender: row.original.slug })}
                          >
                            {shortId(row.original.slug)}
                          </Button>
                        }
                      />
                      <TooltipContent>{row.original.slug}</TooltipContent>
                    </Tooltip>
                  ),
                },
                {
                  accessorKey: "billSlug",
                  header: "Bill",
                  cell: ({ row }) => (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <span className="font-mono text-xs text-muted-foreground">
                            {shortId(row.original.billSlug)}
                          </span>
                        }
                      />
                      <TooltipContent>{row.original.billSlug}</TooltipContent>
                    </Tooltip>
                  ),
                },
                {
                  accessorKey: "provider",
                  header: "Provider",
                  cell: ({ row }) => <Badge variant="secondary">{tenderLabel[row.original.provider]}</Badge>,
                },
                {
                  accessorKey: "amountMinor",
                  header: "Expected",
                  cell: ({ row }) => <span className="font-mono font-medium">{money(row.original.amountMinor)}</span>,
                },
                {
                  accessorKey: "paymentStatus",
                  header: "Status",
                  cell: ({ row }) => (
                    <StatusBadge
                      tone={reviewStatusTone(row.original.paymentStatus)}
                      label={paymentStatusLabels[row.original.paymentStatus]}
                    />
                  ),
                },
              ]}
            />
            {queue.hasNextPage && (
              <Button
                variant="outline"
                className="w-fit"
                disabled={queue.isFetchingNextPage}
                onClick={() => void queue.fetchNextPage()}
              >
                Load more
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {tender && details.isPending && <Skeleton className="h-44" role="status" aria-label="Loading payment details" />}
      {tender && details.isError && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage(details.error, "Could not load this payment.")}</AlertDescription>
        </Alert>
      )}
      {details.data && (
        <ReviewDetails
          key={details.data.slug}
          session={session}
          outlet={outlet}
          payment={details.data}
          refresh={() => {
            void details.refetch();
            void queue.refetch();
          }}
        />
      )}
    </div>
  );
}

function ReviewDetails({
  session,
  outlet,
  payment,
  refresh,
}: Context & { payment: PaymentReviewDetails; refresh: () => void }) {
  const command = useCounterCommand(session, outlet);
  const [action, setAction] = useState<"escalate" | "resolve" | null>(null);
  const [copied, setCopied] = useState(false);
  const operator = session.permissions.includes("payment.reconcile");
  const terminal = payment.paymentStatus === "verified_success" || payment.paymentStatus === "verified_failed";
  const failure = command.isError ? errorMessage(command.error, "Could not update this payment.") : undefined;

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="font-display text-xl font-semibold tabular-nums">
                  {money(payment.amountMinor)}
                </CardTitle>
                <StatusBadge
                  tone={reviewStatusTone(payment.paymentStatus)}
                  label={paymentStatusLabels[payment.paymentStatus]}
                />
                <Badge variant="secondary">{tenderLabel[payment.provider]}</Badge>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="truncate font-mono">{payment.slug}</span>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Copy payment ID"
                        onClick={() => {
                          void navigator.clipboard.writeText(payment.slug).then(() => {
                            setCopied(true);
                            window.setTimeout(() => setCopied(false), 1500);
                          });
                        }}
                      >
                        <Copy className="size-3" aria-hidden="true" />
                      </Button>
                    }
                  />
                  <TooltipContent>{copied ? "Copied!" : "Copy payment ID"}</TooltipContent>
                </Tooltip>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid gap-4 pt-4">
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              ["Bill reference", payment.billSlug, true],
              ["Reason", payment.reviewReason ? readableReviewCode(payment.reviewReason) : "—", false],
              ["Provider checkout reference", payment.providerReference ?? "Unavailable", true],
              ["Verified reference", payment.verifiedReference ?? "Unavailable", true],
              [
                "Last provider check",
                payment.lastVerifiedAt ? new Date(payment.lastVerifiedAt).toLocaleString() : "None recorded",
                false,
              ],
            ].map(([label, value, mono]) => (
              <div
                key={String(label)}
                className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5"
              >
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd
                  className={`mt-0.5 text-sm font-medium text-foreground [overflow-wrap:anywhere] ${
                    mono ? "font-mono text-xs" : ""
                  }`}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {!terminal && (
            <div className="flex items-start gap-2 rounded-lg border border-border/60 bg-background/60 p-3 text-xs text-muted-foreground">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-status-warning-fg" aria-hidden="true" />
              <span>{paymentReviewGuidance}</span>
            </div>
          )}

          {!operator && !terminal && (
            <div className="rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
              Payment checks (Verify with provider, Escalate, Release unissued payment) require{" "}
              <span className="font-mono text-foreground">payment.reconcile</span> permission. Contact a Shift Manager, Finance operator, or Owner.
            </div>
          )}

          {operator && !terminal && (
            <div className="flex flex-wrap gap-2">
              {payment.canVerify && (
                <Button
                  disabled={command.isPending}
                  onClick={() => {
                    command.mutate({ endpoint: attemptEndpoint(payment.slug) + "/verify", body: {} }, { onSettled: refresh });
                  }}
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Verify with provider
                </Button>
              )}
              <Button
                variant="outline"
                disabled={command.isPending}
                onClick={() => {
                  command.reset();
                  setAction("escalate");
                }}
              >
                Escalate
              </Button>
              {payment.canReleaseUnissued && (
                <Button
                  variant="outline"
                  disabled={command.isPending}
                  onClick={() => {
                    command.reset();
                    setAction("resolve");
                  }}
                >
                  Release unissued payment
                </Button>
              )}
            </div>
          )}

          {failure && !action && (
            <Alert variant="destructive">
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-5">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="flex items-center gap-2 font-display text-base">
            <History className="size-4 text-primary" aria-hidden="true" />
            Attempt timeline
          </CardTitle>
          <CardDescription>Chronological verification and checkout events.</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          {payment.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No events recorded.</p>
          ) : (
            <ol className="relative ml-2 grid gap-4 border-l border-border/80 pl-5">
              {payment.history.map((event) => (
                <li key={event.slug} className="relative">
                  <span
                    className="absolute top-1 -left-[25px] flex size-3 items-center justify-center rounded-full border border-primary bg-background"
                    aria-hidden="true"
                  >
                    <span className="size-1.5 rounded-full bg-primary" />
                  </span>
                  <p className="text-sm font-medium text-foreground">
                    {readableReviewCode(event.action)}
                  </p>
                  {(event.details.caseReference || event.details.reason) && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {[
                        event.details.caseReference ? `Case ${event.details.caseReference}` : null,
                        event.details.reason ? readableReviewCode(event.details.reason) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  <time
                    dateTime={event.at}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground"
                  >
                    <Clock className="size-3" aria-hidden="true" />
                    {new Date(event.at).toLocaleString()}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      {action && (
        <OperationDialog
          title={action === "escalate" ? "Escalate payment review" : "Release unissued payment"}
          description={
            action === "escalate"
              ? "Record an optional merchant support case reference. The amount stays reserved."
              : "Cafe POS will release the reservation only if checkout was never issued."
          }
          open
          pending={command.isPending}
          error={failure}
          onOpenChange={(open) => {
            if (!open) setAction(null);
          }}
          submit={(form) => {
            const caseReference = String(form.get("caseReference") ?? "").trim();
            command.mutate(
              {
                endpoint: attemptEndpoint(payment.slug) + "/" + action,
                body: {
                  expectedVersion: payment.version,
                  ...(action === "escalate" && caseReference ? { caseReference } : {}),
                },
              },
              {
                onSuccess: () => {
                  setAction(null);
                  refresh();
                },
              }
            );
          }}
        >
          {action === "escalate" && (
            <TextField name="caseReference" label="Merchant support case reference" maxLength={80} required={false} />
          )}
        </OperationDialog>
      )}
    </div>
  );
}
