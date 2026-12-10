import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Receipt, TrendingUp } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { KpiCard } from "@/components/common/kpi-card";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/data-display/status-badge";
import { RecordsTable } from "@/components/data-table/records-table";
import { OperationDialog, TextField } from "@/components/dialogs/operation-dialog";
import { ErrorState, LoadingSkeleton } from "@/components/feedback/state-views";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSubscriptionRead } from "@/features/subscriptions/hooks/use-subscriptions";
import { displayDate, formatPlatformMinor, type SubscriptionRevenue } from "@/features/subscriptions/types/subscription.types";
import { platformFinanceService } from "@/features/platform/finance/api/finance.api";
import { errorMessage } from "@/lib/api";
import { money } from "@/lib/money";

export function PlatformFinancePage() {
  const { session } = useOutletContext<WorkspaceContext>();
  const cache = useQueryClient();
  const [showCoupon, setShowCoupon] = useState(false);
  const [couponError, setCouponError] = useState("");

  const revenue = useSubscriptionRead<SubscriptionRevenue>("/platform/subscription-revenue", session);
  const invoices = useQuery({
    queryKey: ["platform", "invoices"],
    queryFn: ({ signal }) => platformFinanceService.listInvoices(signal),
  });
  const payments = useQuery({
    queryKey: ["platform", "subscription-payments"],
    queryFn: ({ signal }) => platformFinanceService.listSubscriptionPayments(signal),
  });
  const coupons = useQuery({
    queryKey: ["platform", "coupons"],
    queryFn: ({ signal }) => platformFinanceService.listCoupons(signal),
  });

  const createCoupon = useMutation({
    mutationFn: (body: { code: string; discountType: string; discountValue: number }) =>
      platformFinanceService.createCoupon(body),
    onSuccess: () => {
      setShowCoupon(false);
      toast.success("Coupon created.");
      void cache.invalidateQueries({ queryKey: ["platform", "coupons"] });
    },
    onError: (err) => setCouponError(errorMessage(err, "Could not create coupon.")),
  });

  const deactivateCoupon = useMutation({
    mutationFn: (slug: string) => platformFinanceService.deactivateCoupon(slug),
    onSuccess: () => {
      toast.success("Coupon deactivated.");
      void cache.invalidateQueries({ queryKey: ["platform", "coupons"] });
    },
  });

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="Platform Finance"
          title="SaaS Revenue, Invoices & Coupons"
          subtitle="Cafe POS platform subscription billing (strictly separated from tenant restaurant sales)."
          icon={<Receipt className="size-5" />}
          actions={
            <Button onClick={() => { setCouponError(""); setShowCoupon(true); }}>
              <Plus className="mr-1.5 size-4" /> Create coupon
            </Button>
          }
        />

        {revenue.data && (
          <div className="grid gap-3 sm:grid-cols-3">
            <KpiCard label="Gross Subscription Revenue" value={formatPlatformMinor(revenue.data.grossMinor)} valueClassName="text-status-success-fg" icon={<TrendingUp className="size-4 text-status-success-fg" />} />
            <KpiCard label="Tax Collected" value={formatPlatformMinor(revenue.data.taxMinor)} />
            <KpiCard label="Paid Invoices" value={revenue.data.paidInvoices} />
          </div>
        )}

        <Tabs defaultValue="invoices" className="flex-col">
          <TabsList className="w-fit">
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
            <TabsTrigger value="payments">Subscription payments</TabsTrigger>
            <TabsTrigger value="coupons">Coupons & promotions</TabsTrigger>
          </TabsList>

          <TabsContent value="invoices" className="pt-2">
            {invoices.isError && <ErrorState message={errorMessage(invoices.error, "Could not load invoices.")} />}
            {invoices.isPending ? <LoadingSkeleton rows={3} /> : (
              <RecordsTable
                title="Platform subscription invoices"
                rows={invoices.data ?? []}
                rowKey={(i) => i.slug}
                empty="No subscription invoices issued."
                columns={[
                  { id: "num", header: "Invoice #", cell: ({ row }) => <span className="font-mono">{row.original.invoiceNumber}</span> },
                  { id: "biz", header: "Business", cell: ({ row }) => row.original.businessName },
                  { id: "purpose", header: "Purpose", cell: ({ row }) => row.original.purpose },
                  { id: "total", header: "Total", cell: ({ row }) => <span className="font-mono">{money(row.original.totalMinor)}</span> },
                  { id: "st", header: "Status", cell: ({ row }) => <StatusBadge tone={row.original.status === "paid" ? "success" : "warning"} label={row.original.status} /> },
                  { id: "due", header: "Due / Paid", cell: ({ row }) => displayDate(row.original.paidAt ?? row.original.dueAt) },
                ]}
              />
            )}
          </TabsContent>

          <TabsContent value="payments" className="pt-2">
            {payments.isError && <ErrorState message={errorMessage(payments.error, "Could not load payments.")} />}
            {payments.isPending ? <LoadingSkeleton rows={3} /> : (
              <RecordsTable
                title="Platform payment attempts"
                rows={payments.data ?? []}
                rowKey={(p) => p.slug}
                empty="No subscription payment attempts."
                columns={[
                  { id: "biz", header: "Business", cell: ({ row }) => row.original.businessSlug },
                  { id: "prov", header: "Provider", cell: ({ row }) => row.original.provider },
                  { id: "amt", header: "Amount", cell: ({ row }) => <span className="font-mono">{money(row.original.amountMinor)}</span> },
                  { id: "st", header: "Status", cell: ({ row }) => <StatusBadge tone={row.original.status === "paid" ? "success" : "warning"} label={row.original.status} /> },
                ]}
              />
            )}
          </TabsContent>

          <TabsContent value="coupons" className="pt-2">
            {coupons.isError && <ErrorState message={errorMessage(coupons.error, "Could not load coupons.")} />}
            {coupons.isPending ? <LoadingSkeleton rows={3} /> : (
              <RecordsTable
                title="Subscription coupons"
                rows={coupons.data ?? []}
                rowKey={(c) => c.slug}
                empty="No coupons created."
                columns={[
                  { id: "code", header: "Code", cell: ({ row }) => <span className="font-mono font-semibold">{row.original.code}</span> },
                  { id: "disc", header: "Discount", cell: ({ row }) => row.original.discountType === "percentage" ? `${row.original.discountValue}%` : money(row.original.discountValue) },
                  { id: "red", header: "Redemptions", cell: ({ row }) => `${row.original.redemptionCount} / ${row.original.maxRedemptions ?? "∞"}` },
                  { id: "st", header: "Status", cell: ({ row }) => <StatusBadge tone={row.original.active ? "success" : "neutral"} label={row.original.active ? "active" : "inactive"} /> },
                  {
                    id: "act",
                    header: "Action",
                    cell: ({ row }) =>
                      row.original.active && (
                        <Button size="sm" variant="outline" disabled={deactivateCoupon.isPending} onClick={() => deactivateCoupon.mutate(row.original.slug)}>
                          Deactivate
                        </Button>
                      ),
                  },
                ]}
              />
            )}
          </TabsContent>
        </Tabs>

        {showCoupon && (
          <OperationDialog
            title="Create subscription coupon"
            description="Create a percentage discount coupon for eligible subscription checkouts."
            open
            pending={createCoupon.isPending}
            confirm="Create coupon"
            error={couponError}
            onOpenChange={(open) => { if (!open) setShowCoupon(false); }}
            submit={(form) => {
              const code = String(form.get("code") ?? "").trim().toUpperCase();
              const pct = Number(form.get("discountValue") ?? 10);
              createCoupon.mutate({ code, discountType: "percentage", discountValue: pct });
            }}
          >
            <TextField name="code" label="Coupon code (e.g. LAUNCH20)" required />
            <TextField name="discountValue" label="Percentage discount (1-100)" type="number" defaultValue="20" min={1} max={100} required />
          </OperationDialog>
        )}
      </div>
    </div>
  );
}
