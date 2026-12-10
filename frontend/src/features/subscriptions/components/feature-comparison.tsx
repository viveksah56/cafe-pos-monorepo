import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SubscriptionPlan } from "../types/subscription.types";
import { formatLimitBadge } from "./pricing-card";

const COMPARISON_GROUPS: { title: string; keys: { key: string; label: string }[] }[] = [
  {
    title: "Quotas & capacity",
    keys: [
      { key: "max_outlets", label: "Outlets" },
      { key: "max_staff", label: "Staff accounts" },
      { key: "max_registers", label: "Cash registers" },
      { key: "max_devices", label: "POS & KDS devices" },
    ],
  },
  {
    title: "Core café & floor",
    keys: [
      { key: "pos", label: "POS billing & cash drawer" },
      { key: "table_management", label: "Floor & table management" },
      { key: "kitchen_display", label: "Kitchen display (KDS)" },
      { key: "guest_ordering", label: "QR guest ordering" },
      { key: "multi_outlet", label: "Multi-outlet management" },
    ],
  },
  {
    title: "Inventory & procurement",
    keys: [
      { key: "inventory", label: "Basic stock tracking" },
      { key: "advanced_inventory", label: "Recipes & transfers" },
      { key: "procurement", label: "Purchase orders & receiving" },
      { key: "supplier_management", label: "Supplier management" },
    ],
  },
  {
    title: "Payments, loyalty & delivery",
    keys: [
      { key: "digital_payments", label: "Khalti, eSewa & QR payments" },
      { key: "customer_profiles", label: "Customer profiles" },
      { key: "loyalty_programs", label: "Loyalty points ledger" },
      { key: "delivery_management", label: "Delivery management" },
      { key: "courier_dispatch", label: "Courier dispatch" },
    ],
  },
  {
    title: "Administration & compliance",
    keys: [
      { key: "advanced_reports", label: "Executive reports" },
      { key: "custom_branding", label: "Custom café branding" },
      { key: "mobile_access", label: "Flutter mobile app" },
      { key: "offline_selling", label: "Offline selling & sync" },
      { key: "fiscal_integration", label: "IRD fiscal reporting (mandatory)" },
      { key: "audit_exports", label: "Immutable audit exports (mandatory)" },
    ],
  },
];

export function FeatureComparison({
  plans,
  defaultExpanded = false,
}: {
  plans: SubscriptionPlan[];
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (plans.length === 0) return null;

  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="text-base">Compare plan features & quotas</CardTitle>
          <p className="text-xs text-muted-foreground">
            Side-by-side breakdown of backend-enforced capabilities and resource limits.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setExpanded((v) => !v)}>
          {expanded ? (
            <>
              Hide comparison <ChevronUp className="ml-1 size-4" />
            </>
          ) : (
            <>
              Expand comparison <ChevronDown className="ml-1 size-4" />
            </>
          )}
        </Button>
      </CardHeader>

      {expanded && (
        <CardContent className="overflow-x-auto pt-0">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border/70">
                <th className="py-2.5 pr-4 font-medium text-muted-foreground">Capability</th>
                {plans.map((plan) => (
                  <th key={plan.slug} className="px-3 py-2.5 text-center font-semibold">
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARISON_GROUPS.map((group) => (
                <>
                  <tr key={group.title} className="bg-muted/30">
                    <td
                      colSpan={plans.length + 1}
                      className="px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      {group.title}
                    </td>
                  </tr>
                  {group.keys.map((row) => (
                    <tr key={row.key} className="border-b border-border/40">
                      <td className="py-2 pr-4 text-foreground/90">{row.label}</td>
                      {plans.map((plan) => {
                        const feat = plan.versions[0]?.features.find((f) => f.key === row.key);
                        if (row.key.startsWith("max_")) {
                          return (
                            <td key={plan.slug} className="px-3 py-2 text-center font-mono text-[11px]">
                              {feat ? formatLimitBadge(row.key, feat.enabled, feat.limit) : "—"}
                            </td>
                          );
                        }
                        return (
                          <td key={plan.slug} className="px-3 py-2 text-center">
                            {feat?.enabled ? (
                              <Check className="mx-auto size-4 text-primary" />
                            ) : (
                              <Minus className="mx-auto size-3.5 text-muted-foreground/50" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </>
              ))}
            </tbody>
          </table>
        </CardContent>
      )}
    </Card>
  );
}
