import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Session } from "@/features/auth/types/session.types";
import { useEntitlements } from "../hooks/use-entitlements";
import { accessMessages, limitMessage, planAllows, planLimitLabels, type PlanLimit } from "../types/entitlements.types";

export function SubscriptionAccessBanner({ session }: { session: Session }) {
  const { data } = useEntitlements(session);
  const message = data && accessMessages[data.access];
  if (!message) return null;
  return <Alert className="mx-4 mt-3 w-auto sm:mx-6">
    <AlertDescription className="flex flex-wrap items-center gap-2">
      <span>{message}</span>
      {session.roleSlug === "role-owner" && <Link to="/app/subscription"
        className={buttonVariants({ variant: "link", size: "sm" })}>Manage subscription</Link>}
    </AlertDescription>
  </Alert>;
}

export function FeatureGuard({ session, feature, children, fallback }: {
  session: Session; feature: string; children: ReactNode; fallback?: ReactNode;
}) {
  const { data } = useEntitlements(session);
  return planAllows(data, feature) ? children : fallback ?? null;
}

export function PlanUsageCard({ session }: { session: Session }) {
  const { data, isError } = useEntitlements(session);
  if (isError) return <p role="alert">Could not load plan limits.</p>;
  if (!data) return null;
  return <Card>
    <CardHeader><CardTitle>Plan access and limits</CardTitle></CardHeader>
    <CardContent className="grid gap-4">
      {data.plan && <p className="text-sm">Plan {data.plan.slug} · version {data.plan.version}</p>}
      {(data.access === "legacy" || data.access === "unrestricted") && <p className="text-sm text-muted-foreground">
        {data.access === "legacy" ? "This existing business is outside subscription enforcement." : "Subscription enforcement is off."}
      </p>}
      <dl className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(planLimitLabels) as PlanLimit[]).map(key => {
          const usage = data.limits[key];
          if (!usage) return null;
          const name = planLimitLabels[key];
          return <div key={key} className="rounded-md border p-3">
            <dt className="font-medium">{name}</dt>
            <dd className="text-sm">{usage.used} used · {usage.unlimited ? "Unlimited" : usage.configured ?
              `${usage.maximum} maximum · ${usage.remaining} remaining` : "Limit unavailable"}</dd>
            {limitMessage(usage, name) && <dd className="text-sm text-muted-foreground">{limitMessage(usage, name)}</dd>}
          </div>;
        })}
      </dl>
      <ul className="flex flex-wrap gap-2">{Object.entries(data.features).map(([name, available]) => <li key={name}>
        <Badge variant={available ? "secondary" : "outline"}>{name.replaceAll("_", " ")} · {available ? "available" : "restricted"}</Badge>
      </li>)}</ul>
      {Object.values(data.limits).some(row => row.overLimit) && <p className="text-sm">
        Existing records remain accessible. Free capacity or review a plan upgrade before adding resources.
      </p>}
    </CardContent>
  </Card>;
}
