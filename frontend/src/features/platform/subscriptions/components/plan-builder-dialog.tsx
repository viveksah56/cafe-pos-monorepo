import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Eye, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupInput, InputGroupTextarea } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Session } from "@/features/auth/types/session.types";
import { PricingCard } from "@/features/subscriptions/components/pricing-card";
import { useSubscriptionAction, useSubscriptionRead } from "@/features/subscriptions/hooks/use-subscriptions";
import type {
  FeatureRegistryPayload,
  Interval,
  PlanStatus,
  PlanType,
  PlanVisibility,
  SubscriptionPlan,
  SupportLevel,
} from "@/features/subscriptions/types/subscription.types";
import { errorMessage } from "@/lib/api";

const STEPS = [
  "Basic info",
  "Pricing & trial",
  "Features",
  "Resource limits",
  "Preview & save",
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  core_operations: "Core restaurant operations",
  inventory: "Inventory & procurement",
  payments_fiscal: "Payments & fiscal",
  customer_management: "Customer & loyalty",
  delivery: "Delivery & couriers",
  business_admin: "Business administration",
};

export type PlanBuilderMode =
  | { kind: "create" }
  | { kind: "edit"; plan: SubscriptionPlan }
  | { kind: "version"; plan: SubscriptionPlan }
  | { kind: "custom"; targetBusinessSlug?: string; requestSlug?: string; defaultOutlets?: number | null; defaultStaff?: number | null };

export function PlanBuilderDialog({
  session,
  mode,
  open,
  onOpenChange,
}: {
  session: Session;
  mode: PlanBuilderMode | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const registry = useSubscriptionRead<FeatureRegistryPayload>("/platform/subscription-features", session, open);
  const command = useSubscriptionAction(session);

  const existingPlan = mode && "plan" in mode ? mode.plan : undefined;
  const existingVersion = existingPlan?.versions[0];

  const [step, setStep] = useState(0);
  const [slug, setSlug] = useState(
    existingPlan?.slug ?? (mode?.kind === "custom" ? `custom-${Date.now().toString(36)}` : ""),
  );
  const [name, setName] = useState(existingPlan?.name ?? (mode?.kind === "custom" ? "Custom Enterprise Plan" : ""));
  const [description, setDescription] = useState(existingPlan?.description ?? "");
  const [planType, setPlanType] = useState<PlanType>(
    existingPlan?.planType ?? (mode?.kind === "custom" ? "custom" : "standard"),
  );
  const [visibility, setVisibility] = useState<PlanVisibility>(
    existingPlan?.visibility ?? (mode?.kind === "custom" ? "private" : "public"),
  );
  const [status] = useState<PlanStatus>(existingPlan?.status ?? "draft");
  const [supportLevel, setSupportLevel] = useState<SupportLevel>(existingPlan?.supportLevel ?? "standard");
  const [isRecommended, setIsRecommended] = useState(Boolean(existingPlan?.isRecommended));
  const [badgeLabel, setBadgeLabel] = useState(existingPlan?.badgeLabel ?? "");
  const [displayOrder, setDisplayOrder] = useState(String(existingPlan?.displayOrder ?? 100));
  const [isQuoteBased, setIsQuoteBased] = useState(Boolean(existingPlan?.isQuoteBased));

  const [trialDays, setTrialDays] = useState(String(existingVersion?.trialDays ?? 14));
  const [graceDays, setGraceDays] = useState(String(existingVersion?.graceDays ?? 7));
  const [monthlyMinor, setMonthlyMinor] = useState(
    String(existingVersion?.prices.find((p) => p.interval === "monthly")?.amountMinor ?? 199900),
  );
  const [quarterlyEnabled, setQuarterlyEnabled] = useState(
    Boolean(existingVersion?.prices.some((p) => p.interval === "quarterly")),
  );
  const [quarterlyMinor, setQuarterlyMinor] = useState(
    String(existingVersion?.prices.find((p) => p.interval === "quarterly")?.amountMinor ?? 549900),
  );
  const [yearlyEnabled, setYearlyEnabled] = useState(
    existingVersion ? existingVersion.prices.some((p) => p.interval === "yearly") : true,
  );
  const [yearlyMinor, setYearlyMinor] = useState(
    String(existingVersion?.prices.find((p) => p.interval === "yearly")?.amountMinor ?? 1999000),
  );

  const [selectedFeatures, setSelectedFeatures] = useState<Set<string>>(() => {
    const initial = new Set<string>(["pos", "cash_payments", "payment_reconciliation", "fiscal_integration", "audit_exports"]);
    for (const f of existingVersion?.features ?? []) {
      if (!f.key.startsWith("max_") && f.enabled) initial.add(f.key);
    }
    return initial;
  });

  const [limits, setLimits] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {
      max_outlets: mode?.kind === "custom" && mode.defaultOutlets ? String(mode.defaultOutlets) : "1",
      max_staff: mode?.kind === "custom" && mode.defaultStaff ? String(mode.defaultStaff) : "5",
      max_registers: "1",
      max_devices: "2",
    };
    for (const f of existingVersion?.features ?? []) {
      if (f.key.startsWith("max_")) {
        initial[f.key] = f.limit === null ? "" : String(f.limit);
      }
    }
    return initial;
  });

  const [targetBusiness, setTargetBusiness] = useState(
    mode?.kind === "custom" ? (mode.targetBusinessSlug ?? "") : "",
  );
  const [previewInterval, setPreviewInterval] = useState<Interval>("monthly");
  const [formError, setFormError] = useState("");

  const groupedFeatures = useMemo(() => {
    const groups = new Map<string, NonNullable<FeatureRegistryPayload["features"]>>();
    for (const feat of registry.data?.features ?? []) {
      const list = groups.get(feat.category) ?? [];
      list.push(feat);
      groups.set(feat.category, list);
    }
    return Array.from(groups.entries());
  }, [registry.data]);

  function buildPrices() {
    const list: { interval: Interval; amountMinor: number }[] = [
      { interval: "monthly", amountMinor: isQuoteBased || planType === "free" ? 0 : Math.max(0, Number(monthlyMinor) || 0) },
    ];
    if (quarterlyEnabled) {
      list.push({
        interval: "quarterly",
        amountMinor: isQuoteBased || planType === "free" ? 0 : Math.max(0, Number(quarterlyMinor) || 0),
      });
    }
    if (yearlyEnabled) {
      list.push({
        interval: "yearly",
        amountMinor: isQuoteBased || planType === "free" ? 0 : Math.max(0, Number(yearlyMinor) || 0),
      });
    }
    return list;
  }

  function buildFeaturesPayload() {
    const limitEntries = Object.entries(limits).map(([key, val]) => ({
      key,
      enabled: true,
      limit: val.trim() === "" ? null : Math.max(0, Number(val) || 0),
    }));
    const featEntries = Array.from(selectedFeatures).map((key) => ({
      key,
      enabled: true,
      limit: null,
    }));
    return [...limitEntries, ...featEntries];
  }

  const previewPlan: SubscriptionPlan = {
    slug: slug || "preview-plan",
    name: name || "Untitled Plan",
    description: description || "Dynamic SaaS plan preview.",
    active: status === "published",
    planType,
    status,
    visibility,
    isRecommended,
    displayOrder: Number(displayOrder) || 100,
    badgeLabel: badgeLabel.trim() || null,
    supportLevel,
    isQuoteBased,
    versions: [
      {
        slug: "preview-version",
        version: (existingVersion?.version ?? 0) + 1,
        effectiveFrom: new Date().toISOString(),
        trialDays: Number(trialDays) || 0,
        graceDays: Number(graceDays) || 0,
        prices: buildPrices().map((p) => ({
          slug: `preview-${p.interval}`,
          currency: "NPR",
          interval: p.interval,
          amountMinor: p.amountMinor,
        })),
        features: buildFeaturesPayload(),
      },
    ],
  };

  function toggleFeature(key: string, mandatory: boolean) {
    if (mandatory) return;
    setSelectedFeatures((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function submit(publishNow: boolean) {
    setFormError("");
    const versionPayload = {
      trialDays: Math.max(0, Number(trialDays) || 0),
      graceDays: Math.max(0, Number(graceDays) || 0),
      prices: buildPrices(),
      features: buildFeaturesPayload(),
    };

    try {
      if (mode?.kind === "edit" && existingPlan) {
        await command.mutateAsync({
          path: `/platform/subscription-plans/${existingPlan.slug}`,
          method: "patch",
          body: {
            name: name.trim(),
            description: description.trim(),
            planType,
            visibility,
            supportLevel,
            isRecommended,
            badgeLabel: badgeLabel.trim() || null,
            displayOrder: Number(displayOrder) || 100,
            isQuoteBased,
            status: publishNow ? "published" : status,
          },
        });
      } else if (mode?.kind === "version" && existingPlan) {
        await command.mutateAsync({
          path: `/platform/subscription-plans/${existingPlan.slug}/versions`,
          body: versionPayload,
        });
      } else if (mode?.kind === "custom") {
        await command.mutateAsync({
          path: "/platform/custom-plans",
          body: {
            slug: slug.trim(),
            name: name.trim(),
            description: description.trim(),
            supportLevel,
            badgeLabel: badgeLabel.trim() || "Custom",
            publishImmediately: publishNow,
            businessSlug: targetBusiness.trim() || undefined,
            requestSlug: mode.requestSlug,
            version: versionPayload,
          },
        });
      } else {
        await command.mutateAsync({
          path: "/platform/subscription-plans",
          body: {
            slug: slug.trim(),
            name: name.trim(),
            description: description.trim(),
            planType,
            status: publishNow ? "published" : "draft",
            visibility,
            isRecommended,
            displayOrder: Number(displayOrder) || 100,
            badgeLabel: badgeLabel.trim() || null,
            supportLevel,
            isQuoteBased,
            version: versionPayload,
          },
        });
      }
      onOpenChange(false);
    } catch (err) {
      setFormError(errorMessage(err, "Could not save subscription plan."));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode?.kind === "edit"
              ? `Edit ${existingPlan?.name}`
              : mode?.kind === "version"
                ? `New version for ${existingPlan?.name}`
                : mode?.kind === "custom"
                  ? "Create private custom plan"
                  : "Create subscription plan"}
          </DialogTitle>
          <DialogDescription>
            5-step dynamic plan builder with centralized feature registry and live pricing preview.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5 border-b border-border/60 pb-3">
          {STEPS.map((label, idx) => (
            <Button
              key={label}
              type="button"
              size="sm"
              variant={step === idx ? "default" : "outline"}
              className="h-7 text-xs"
              onClick={() => setStep(idx)}
            >
              {idx + 1}. {label}
            </Button>
          ))}
        </div>

        {(formError || command.error) && (
          <Alert variant="destructive">
            <AlertDescription>{formError || errorMessage(command.error, "Could not save subscription plan.")}</AlertDescription>
          </Alert>
        )}

        {step === 0 && (
          <div className="grid gap-3">
            {mode?.kind === "custom" && (
              <Field>
                <FieldLabel htmlFor="pb-biz">Assign to business slug</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="pb-biz"
                    placeholder="business-web-cafe"
                    value={targetBusiness}
                    onChange={(e) => setTargetBusiness(e.target.value)}
                  />
                </InputGroup>
              </Field>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="pb-slug">Plan slug</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="pb-slug"
                    disabled={mode?.kind === "edit" || mode?.kind === "version"}
                    placeholder="roastery-plus"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                  />
                </InputGroup>
              </Field>
              <Field>
                <FieldLabel htmlFor="pb-name">Plan name</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="pb-name"
                    placeholder="Roastery Plus"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </InputGroup>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="pb-desc">Marketing description</FieldLabel>
              <InputGroup>
                <InputGroupTextarea
                  id="pb-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </InputGroup>
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="pb-type">Plan type</FieldLabel>
                <NativeSelect id="pb-type" value={planType} onChange={(e) => setPlanType(e.target.value as PlanType)}>
                  <NativeSelectOption value="free">Free</NativeSelectOption>
                  <NativeSelectOption value="standard">Standard</NativeSelectOption>
                  <NativeSelectOption value="enterprise">Enterprise</NativeSelectOption>
                  <NativeSelectOption value="custom">Custom</NativeSelectOption>
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="pb-vis">Visibility</FieldLabel>
                <NativeSelect id="pb-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as PlanVisibility)}>
                  <NativeSelectOption value="public">Public catalog</NativeSelectOption>
                  <NativeSelectOption value="private">Private (assigned only)</NativeSelectOption>
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="pb-sup">Support level</FieldLabel>
                <NativeSelect id="pb-sup" value={supportLevel} onChange={(e) => setSupportLevel(e.target.value as SupportLevel)}>
                  <NativeSelectOption value="community">Community</NativeSelectOption>
                  <NativeSelectOption value="standard">Standard</NativeSelectOption>
                  <NativeSelectOption value="priority">Priority</NativeSelectOption>
                  <NativeSelectOption value="dedicated">Dedicated</NativeSelectOption>
                </NativeSelect>
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="pb-badge">Badge label (optional)</FieldLabel>
                <InputGroup>
                  <InputGroupInput id="pb-badge" placeholder="Recommended" value={badgeLabel} onChange={(e) => setBadgeLabel(e.target.value)} />
                </InputGroup>
              </Field>
              <Field>
                <FieldLabel htmlFor="pb-order">Display order</FieldLabel>
                <InputGroup>
                  <InputGroupInput id="pb-order" type="number" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} />
                </InputGroup>
              </Field>
              <div className="flex flex-col justify-end gap-2 pb-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isRecommended} onChange={(e) => setIsRecommended(e.target.checked)} />
                  <span>Mark as recommended</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isQuoteBased} onChange={(e) => setIsQuoteBased(e.target.checked)} />
                  <span>Quote-based pricing</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="pb-trial">Trial days</FieldLabel>
                <InputGroup>
                  <InputGroupInput id="pb-trial" type="number" min={0} value={trialDays} onChange={(e) => setTrialDays(e.target.value)} />
                </InputGroup>
              </Field>
              <Field>
                <FieldLabel htmlFor="pb-grace">Grace days</FieldLabel>
                <InputGroup>
                  <InputGroupInput id="pb-grace" type="number" min={0} value={graceDays} onChange={(e) => setGraceDays(e.target.value)} />
                </InputGroup>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="pb-m">Monthly price (paisa, e.g. 199900 = NPR 1,999)</FieldLabel>
              <InputGroup>
                <InputGroupInput id="pb-m" type="number" min={0} disabled={isQuoteBased || planType === "free"} value={monthlyMinor} onChange={(e) => setMonthlyMinor(e.target.value)} />
              </InputGroup>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" checked={quarterlyEnabled} onChange={(e) => setQuarterlyEnabled(e.target.checked)} />
                  <span>Enable quarterly billing (paisa)</span>
                </label>
                <InputGroup>
                  <InputGroupInput type="number" min={0} disabled={!quarterlyEnabled || isQuoteBased || planType === "free"} value={quarterlyMinor} onChange={(e) => setQuarterlyMinor(e.target.value)} />
                </InputGroup>
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" checked={yearlyEnabled} onChange={(e) => setYearlyEnabled(e.target.checked)} />
                  <span>Enable yearly billing (paisa)</span>
                </label>
                <InputGroup>
                  <InputGroupInput type="number" min={0} disabled={!yearlyEnabled || isQuoteBased || planType === "free"} value={yearlyMinor} onChange={(e) => setYearlyMinor(e.target.value)} />
                </InputGroup>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            {groupedFeatures.map(([category, feats]) => (
              <div key={category} className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {CATEGORY_LABELS[category] ?? category}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {feats.map((feat) => {
                    const active = selectedFeatures.has(feat.key) || feat.isMandatory;
                    return (
                      <Button
                        key={feat.key}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        disabled={feat.isMandatory}
                        onClick={() => toggleFeature(feat.key, feat.isMandatory)}
                        className="h-7 gap-1 text-xs"
                        title={feat.description}
                      >
                        {active && <Check className="size-3" />}
                        {feat.displayName}
                        {feat.isMandatory && <span className="opacity-70">(Mandatory)</span>}
                        {feat.availabilityStatus === "marketing_only" && <span className="opacity-70">(Marketing)</span>}
                      </Button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {(registry.data?.limits ?? []).filter((l) => l.enforced).map((lim) => (
              <Field key={lim.key}>
                <FieldLabel htmlFor={`lim-${lim.key}`}>
                  {lim.displayName} (blank = Unlimited, 0 = Disabled)
                </FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id={`lim-${lim.key}`}
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    value={limits[lim.key] ?? ""}
                    onChange={(e) => setLimits((prev) => ({ ...prev, [lim.key]: e.target.value }))}
                  />
                </InputGroup>
              </Field>
            ))}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Eye className="size-4 text-primary" />
                <span>Live customer pricing card preview (drafts do not require publishing)</span>
              </div>
              <Tabs value={previewInterval} onValueChange={(v) => setPreviewInterval(v as Interval)}>
                <TabsList>
                  <TabsTrigger value="monthly">Monthly</TabsTrigger>
                  {quarterlyEnabled && <TabsTrigger value="quarterly">Quarterly</TabsTrigger>}
                  {yearlyEnabled && <TabsTrigger value="yearly">Yearly</TabsTrigger>}
                </TabsList>
              </Tabs>
            </div>
            <div className="mx-auto max-w-sm">
              <PricingCard plan={previewPlan} interval={previewInterval} isPreview />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
          <Button type="button" variant="outline" size="sm" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            <ChevronLeft className="mr-1 size-4" /> Back
          </Button>
          <div className="flex flex-wrap gap-2">
            {step < STEPS.length - 1 ? (
              <Button type="button" size="sm" onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>
                Next <ChevronRight className="ml-1 size-4" />
              </Button>
            ) : (
              <>
                {mode?.kind !== "version" && (
                  <Button type="button" variant="outline" size="sm" disabled={command.isPending} onClick={() => void submit(false)}>
                    Save as draft
                  </Button>
                )}
                <Button type="button" size="sm" disabled={command.isPending} onClick={() => void submit(true)}>
                  <Sparkles className="mr-1.5 size-3.5" />
                  {mode?.kind === "version" ? "Publish new version" : "Publish plan"}
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
