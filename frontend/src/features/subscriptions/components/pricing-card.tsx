import { Link } from "react-router-dom";
import { Check, ArrowRight, Sparkles, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { money } from "@/lib/money";
import {
  calculateAnnualSavingsPercent,
  type Interval,
  type SubscriptionPlan,
} from "../types/subscription.types";

const FEATURE_LABELS: Record<string, string> = {
  pos: "POS billing & cash drawer",
  cash_payments: "Cash tender & receipts",
  kitchen_display: "Kitchen display (KDS)",
  table_management: "Floor & table management",
  guest_ordering: "QR guest ordering",
  multi_outlet: "Multi-outlet management",
  inventory: "Basic stock tracking",
  advanced_inventory: "Recipes & branch transfers",
  procurement: "Purchasing & POs",
  supplier_management: "Supplier management",
  digital_payments: "Khalti, eSewa & QR payments",
  payment_reconciliation: "Payment reconciliation",
  fiscal_integration: "Nepal IRD fiscal reporting",
  customer_profiles: "Customer profiles",
  loyalty_programs: "Loyalty & points ledger",
  rewards: "Rewards & vouchers",
  delivery_management: "Delivery management",
  courier_dispatch: "Courier dispatch",
  fleet_management: "Fleet routing",
  advanced_reports: "Executive analytics",
  audit_exports: "Audit trail & exports",
  custom_branding: "Custom café branding",
  mobile_access: "Flutter mobile app",
  offline_selling: "Offline POS sync",
  priority_support: "Priority support SLA",
};

const LIMIT_LABELS: Record<string, string> = {
  max_outlets: "outlets",
  max_staff: "staff accounts",
  max_registers: "cash registers",
  max_devices: "POS & KDS devices",
};

export function formatLimitBadge(key: string, enabled: boolean, limit: number | null) {
  const unit = LIMIT_LABELS[key] ?? key.replace("max_", "").replaceAll("_", " ");
  if (!enabled || limit === 0) return `0 ${unit}`;
  if (limit === null) return `Unlimited ${unit}`;
  return `Up to ${limit} ${unit}`;
}

export function PricingCard({
  plan,
  interval,
  isCurrent = false,
  isPreview = false,
  onRequestQuote,
  onSelectPlan,
}: {
  plan: SubscriptionPlan;
  interval: Interval;
  isCurrent?: boolean;
  isPreview?: boolean;
  onRequestQuote?: (plan: SubscriptionPlan) => void;
  onSelectPlan?: (plan: SubscriptionPlan, priceSlug: string) => void;
}) {
  const latest = plan.versions[0];
  const monthlyPrice = latest?.prices.find((p) => p.interval === "monthly");
  const yearlyPrice = latest?.prices.find((p) => p.interval === "yearly");
  const activePrice =
    latest?.prices.find((p) => p.interval === interval) ??
    monthlyPrice ??
    latest?.prices[0];

  const isRecommended = Boolean(plan.isRecommended);
  const isQuote = Boolean(plan.isQuoteBased || plan.planType === "enterprise");
  const isFree = plan.planType === "free" || (activePrice?.amountMinor === 0 && !isQuote);
  const savingsPct =
    interval === "yearly"
      ? calculateAnnualSavingsPercent(monthlyPrice?.amountMinor, yearlyPrice?.amountMinor)
      : null;

  const limitRows = (latest?.features ?? []).filter((f) => f.key.startsWith("max_"));
  const featureRows = (latest?.features ?? []).filter((f) => !f.key.startsWith("max_") && f.enabled);

  return (
    <Card
      className={`flex flex-col justify-between transition-colors ${
        isRecommended
          ? "border-primary/70 ring-1 ring-primary/35 shadow-lg shadow-primary/10"
          : isCurrent
            ? "border-status-success-border ring-1 ring-status-success-border"
            : "border-border/80"
      }`}
    >
      <CardHeader className="space-y-3 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg tracking-tight">{plan.name}</CardTitle>
            {plan.visibility === "private" && (
              <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                Private
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {isCurrent && (
              <Badge variant="outline" className="border-status-success-border bg-status-success-bg text-status-success-fg text-[11px]">Current plan</Badge>
            )}
            {isRecommended && (
              <Badge variant="default" className="gap-1 text-[11px]">
                <Sparkles className="size-3" />
                {plan.badgeLabel || "Recommended"}
              </Badge>
            )}
            {!isRecommended && plan.badgeLabel && (
              <Badge variant="secondary" className="text-[11px]">
                {plan.badgeLabel}
              </Badge>
            )}
          </div>
        </div>

        <CardDescription className="min-h-10 text-xs leading-relaxed">
          {plan.description}
        </CardDescription>

        <div className="border-t border-border/60 pt-3">
          {isQuote ? (
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold tracking-tight">Custom quote</span>
            </div>
          ) : isFree ? (
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold tabular-nums tracking-tight">
                NPR 0.00
              </span>
              <span className="text-xs text-muted-foreground">/ forever</span>
            </div>
          ) : activePrice ? (
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold tabular-nums tracking-tight">
                {money(activePrice.amountMinor)}
              </span>
              <span className="text-xs text-muted-foreground">/ {activePrice.interval}</span>
              {savingsPct !== null && savingsPct > 0 && (
                <Badge variant="secondary" className="ml-auto text-[10px] text-status-success-fg">
                  Save {savingsPct}%
                </Badge>
              )}
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">Pricing unavailable</span>
          )}

          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span>
              {latest?.trialDays ? `${latest.trialDays}-day free trial` : isQuote ? "Tailored SLA" : "Immediate start"}
            </span>
            {plan.supportLevel && (
              <>
                <span>•</span>
                <span className="inline-flex items-center gap-1 capitalize">
                  <ShieldCheck className="size-3 text-primary/80" />
                  {plan.supportLevel} support
                </span>
              </>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-0">
        <div className="space-y-4">
          {limitRows.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {limitRows.map((lim) => (
                <span
                  key={lim.key}
                  className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground/90"
                >
                  {formatLimitBadge(lim.key, lim.enabled, lim.limit)}
                </span>
              ))}
            </div>
          )}

          <ul className="space-y-1.5 text-xs">
            {featureRows.slice(0, 8).map((feat) => (
              <li key={feat.key} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span>{FEATURE_LABELS[feat.key] ?? feat.key.replaceAll("_", " ")}</span>
              </li>
            ))}
            {featureRows.length > 8 && (
              <li className="pl-5 text-[11px] text-muted-foreground">
                +{featureRows.length - 8} more capabilities included
              </li>
            )}
          </ul>
        </div>

        {isPreview ? (
          <Button variant={isRecommended ? "default" : "outline"} className="w-full" disabled>
            Preview CTA ({isQuote ? "Request quote" : isFree ? "Start free" : `Start ${latest?.trialDays ?? 0}-day trial`})
          </Button>
        ) : isQuote ? (
          <Button
            variant="outline"
            className="w-full"
            onClick={() => onRequestQuote?.(plan)}
          >
            Request custom quote <ArrowRight className="ml-1 size-4" />
          </Button>
        ) : activePrice ? (
          onSelectPlan ? (
            <Button
              variant={isRecommended ? "default" : "outline"}
              className="w-full"
              disabled={isCurrent}
              onClick={() => onSelectPlan(plan, activePrice.slug)}
            >
              {isCurrent
                ? "Active plan"
                : isFree
                  ? "Select Free plan"
                  : latest?.trialDays
                    ? `Start ${latest.trialDays}-day trial`
                    : `Select ${plan.name}`}
              {!isCurrent && <ArrowRight className="ml-1 size-4" />}
            </Button>
          ) : (
            <Link
              to={`/sign-in?plan=${encodeURIComponent(activePrice.slug)}&catalog=${encodeURIComponent(plan.slug)}`}
              className={buttonVariants({ variant: isRecommended ? "default" : "outline", className: "w-full" })}
            >
              {isFree
                ? "Get started free"
                : latest?.trialDays
                  ? `Start ${latest.trialDays}-day trial`
                  : `Select ${plan.name}`}
              <ArrowRight className="ml-1 size-4" />
            </Link>
          )
        ) : null}
      </CardContent>
    </Card>
  );
}
