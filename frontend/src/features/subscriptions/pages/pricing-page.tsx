import { ExternalLayout } from "@/components/common/external-layout";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { errorMessage } from "@/lib/api";
import { CustomPlanRequestForm } from "../components/custom-plan-request-form";
import { FeatureComparison } from "../components/feature-comparison";
import { PricingCard } from "../components/pricing-card";
import { usePublicPlans } from "../hooks/use-subscriptions";
import type { Interval } from "../types/subscription.types";

const INTERVAL_ORDER: Interval[] = ["monthly", "quarterly", "yearly"];
const INTERVAL_LABELS: Record<Interval, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

const FAQS = [
  {
    q: "How do free trials and plan upgrades work?",
    a: "Standard plans include an immediate trial period. Upgrading or switching billing intervals takes effect according to your billing cycle, while existing subscribers keep their contracted plan version pricing.",
  },
  {
    q: "Can we request a custom plan for multiple outlets?",
    a: "Yes. Submit your outlet count, staff size, and feature requirements below. Platform administrators can prepare a private, business-specific quotation and assign it directly to your account.",
  },
  {
    q: "Are statutory fiscal and security features gated by plan?",
    a: "Core settlement, reconciliation, and audit features are available across operational plans. Live fiscal submissions depend on outlet setup and authorization.",
  },
  {
    q: "What happens if we reach an outlet or staff limit?",
    a: "Existing operations continue uninterrupted. Adding new outlets, staff accounts, registers, or devices beyond your quota requires upgrading to a higher tier or custom plan.",
  },
];

export function PricingPage() {
  const plansQuery = usePublicPlans();
  const [interval, setInterval] = useState<Interval>("monthly");

  const plans = useMemo(
    () =>
      (plansQuery.data?.pages.flatMap((page) => page.rows) ?? [])
        .filter((p) => p.slug !== "web-fixture-plan")
        .sort((a, b) => (a.displayOrder ?? 100) - (b.displayOrder ?? 100)),
    [plansQuery.data],
  );

  const availableIntervals = useMemo(() => {
    const found = new Set<Interval>();
    for (const plan of plans) {
      for (const price of plan.versions[0]?.prices ?? []) {
        found.add(price.interval);
      }
    }
    const list = INTERVAL_ORDER.filter((i) => found.has(i));
    return list.length > 0 ? list : (["monthly", "yearly"] as Interval[]);
  }, [plans]);

  const effectiveInterval: Interval = (availableIntervals.includes(interval)
    ? interval
    : availableIntervals[0]) ?? "monthly";

  function scrollToCustomRequest() {
    document.getElementById("custom-plan-request")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <ExternalLayout className="max-w-6xl gap-8"
      actions={<Link to="/sign-in" className={buttonVariants({ variant: "outline", size: "sm" })}>
        <ArrowLeft data-icon="inline-start" aria-hidden /> Sign in
      </Link>}
    >
      <header className="grid items-end gap-5 rounded-2xl bg-sidebar p-5 text-sidebar-foreground sm:p-9 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 flex-col gap-3">
          <h1 className="max-w-[22ch] font-display text-3xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl">
            Plans for one counter or many cafés
          </h1>
          <p className="max-w-[56ch] text-sm leading-6 text-sidebar-foreground/85">
            Compare the tools for taking orders, running the kitchen, and managing stock across your outlets.
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Tabs
            value={effectiveInterval}
            onValueChange={(value) => setInterval(value as Interval)}
          >
            <TabsList>
              {availableIntervals.map((item) => (
                <TabsTrigger key={item} value={item}>
                  {INTERVAL_LABELS[item]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

        </div>
      </header>

      {plansQuery.isPending && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      )}

      {plansQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            {errorMessage(plansQuery.error, "Could not load published subscription plans.")}
          </AlertDescription>
        </Alert>
      )}

      {!plansQuery.isPending && plans.length > 0 && (
        <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <PricingCard
              key={plan.slug}
              plan={plan}
              interval={effectiveInterval}
              onRequestQuote={scrollToCustomRequest}
            />
          ))}
        </section>
      )}

      {plansQuery.hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            disabled={plansQuery.isFetchingNextPage}
            onClick={() => void plansQuery.fetchNextPage()}
          >
            Load more plans
          </Button>
        </div>
      )}

      <FeatureComparison plans={plans} />

      <section id="custom-plan-request">
        <CustomPlanRequestForm />
      </section>

      <section className="grid gap-4">
        <h2 className="text-lg font-semibold tracking-tight">Frequently asked questions</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {FAQS.map((faq) => (
            <Card key={faq.q} className="border-border/70">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">{faq.q}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-muted-foreground">
                {faq.a}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </ExternalLayout>
  );
}
