import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, CheckCircle2, Search, Settings2, Sparkles, UserPlus, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/data-display/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { customersService } from "@/features/customers/api/customers.api";
import type { Session } from "@/features/auth/types/session.types";
import { useOutlets } from "@/features/outlets/hooks/use-outlets";

export function CustomersPage({ session }: { session: Session }) {
  const queryClient = useQueryClient();
  const outlets = useOutlets(session);
  const firstOutlet = outlets.data?.pages[0]?.data[0]?.slug ?? session.outletSlugs[0];
  const canManage = session.permissions.includes("catalog.manage");

  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [purchaseAmount, setPurchaseAmount] = useState("");
  const [configuring, setConfiguring] = useState(false);
  const [earnPts, setEarnPts] = useState("1");
  const [earnPerNpr, setEarnPerNpr] = useState("100");
  const [redeemPts, setRedeemPts] = useState("10");
  const [rewardNpr, setRewardNpr] = useState("50");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const customers = useQuery({
    queryKey: ["customers", session.businessSlug, search],
    queryFn: ({ signal }) => customersService.listCustomers(search || undefined, signal),
  });

  const programs = useQuery({
    queryKey: ["loyalty-programs", session.businessSlug],
    queryFn: ({ signal }) => customersService.listLoyaltyPrograms(signal),
  });

  const activeProgram = programs.data?.find((p) => p.enabled) ?? programs.data?.[0];

  const loyalty = useQuery({
    queryKey: ["customer-loyalty", session.businessSlug, selectedSlug],
    enabled: Boolean(selectedSlug),
    queryFn: ({ signal }) => customersService.getCustomerLoyalty(selectedSlug!, signal),
  });

  const createCustomer = useMutation({
    mutationFn: () => customersService.createCustomer({ name, ...(phone ? { phone } : {}) }),
    onSuccess: (created) => {
      setName("");
      setPhone("");
      if (created?.slug) setSelectedSlug(created.slug);
      setNotice({ kind: "success", text: "Customer added." });
      void queryClient.invalidateQueries({ queryKey: ["customers", session.businessSlug] });
    },
    onError: (err) => setNotice({ kind: "error", text: errorMessage(err, "Could not create customer.") }),
  });

  const saveProgram = useMutation({
    mutationFn: (body: {
      name: string;
      earnPoints: number;
      earnPerAmountPaisa: number;
      redeemPoints: number;
      rewardAmountPaisa: number;
      enabled: boolean;
    }) => customersService.createLoyaltyProgram(body),
    onSuccess: () => {
      setConfiguring(false);
      setNotice({ kind: "success", text: "Auto loyalty rule saved (Rs 100 = 1 point)." });
      void queryClient.invalidateQueries({ queryKey: ["loyalty-programs", session.businessSlug] });
    },
    onError: (err) => setNotice({ kind: "error", text: errorMessage(err, "Could not save loyalty rule.") }),
  });

  const awardPoints = useMutation({
    mutationFn: async (amountPaisa: number) => {
      if (!selectedSlug || !firstOutlet) throw new Error("Select a customer and ensure an outlet is accessible.");
      return customersService.awardLoyaltyPoints(firstOutlet, {
        customerSlug: selectedSlug,
        billSlug: `manual-${crypto.randomUUID()}`,
        eligibleAmountPaisa: amountPaisa,
      });
    },
    onSuccess: (res) => {
      setPurchaseAmount("");
      setNotice({
        kind: "success",
        text: `Awarded ${res.pointsAwarded} point${res.pointsAwarded === 1 ? "" : "s"}. New balance: ${res.pointsBalance} pts.`,
      });
      void queryClient.invalidateQueries({ queryKey: ["customer-loyalty", session.businessSlug, selectedSlug] });
    },
    onError: (err) => setNotice({ kind: "error", text: errorMessage(err, "Could not award loyalty points.") }),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim()) createCustomer.mutate();
  }

  function onSaveProgram(e: FormEvent) {
    e.preventDefault();
    const ep = Math.max(1, Math.round(Number(earnPts) || 1));
    const epa = Math.max(100, Math.round((Number(earnPerNpr) || 100) * 100));
    const rp = Math.max(1, Math.round(Number(redeemPts) || 10));
    const rwa = Math.max(100, Math.round((Number(rewardNpr) || 50) * 100));
    saveProgram.mutate({
      name: "Cafe Loyalty",
      earnPoints: ep,
      earnPerAmountPaisa: epa,
      redeemPoints: rp,
      rewardAmountPaisa: rwa,
      enabled: true,
    });
  }

  const parsedPurchaseNpr = Number(purchaseAmount);
  const previewPoints =
    activeProgram?.enabled && Number.isFinite(parsedPurchaseNpr) && parsedPurchaseNpr > 0
      ? Math.floor((parsedPurchaseNpr * 100) / activeProgram.earnPerAmountPaisa) * activeProgram.earnPoints
      : 0;

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
      <PageHeader
        title="Customers & loyalty"
        subtitle="Manage tenant customer profiles, points balances, and automatic loyalty rules."
        icon={<UsersRound className="size-5" aria-hidden="true" />}
      />

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={
            notice.kind === "error"
              ? "rounded-lg border border-status-error-border bg-status-error-bg px-3.5 py-2.5 text-sm text-status-error-fg"
              : "rounded-lg border border-status-success-border bg-status-success-bg px-3.5 py-2.5 text-sm text-status-success-fg"
          }
        >
          {notice.text}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="font-display text-base">Customer directory</CardTitle>
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or phone"
                aria-label="Search name or phone"
                className="pl-9"
              />
            </div>
          </CardHeader>
          <CardContent className="grid gap-3">
            <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" className="min-w-44 flex-1" required />
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)" className="w-full sm:w-44" />
              <Button type="submit" disabled={createCustomer.isPending}>
                <UserPlus className="size-4" aria-hidden="true" />
                Add customer
              </Button>
            </form>

            <div className="divide-y rounded-lg border">
              {(customers.data ?? []).map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => setSelectedSlug(c.slug)}
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-muted/50"
                >
                  <div>
                    <p className="font-medium">{c.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{c.phone ?? c.email ?? c.slug}</p>
                  </div>
                  <Badge variant={selectedSlug === c.slug ? "default" : "secondary"}>
                    {selectedSlug === c.slug ? "Selected" : "Select"}
                  </Badge>
                </button>
              ))}
              {!customers.isPending && (customers.data?.length ?? 0) === 0 && (
                <p className="p-4 text-sm text-muted-foreground">No customers recorded yet.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 font-display text-base">
                <Award className="size-4 text-primary" aria-hidden="true" />
                Loyalty ledger
              </CardTitle>
              <CardDescription>Automatic points on qualifying purchases.</CardDescription>
            </div>
            {canManage && (
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                aria-label="Configure loyalty rule"
                onClick={() => setConfiguring((prev) => !prev)}
              >
                <Settings2 className="size-4" aria-hidden="true" />
              </Button>
            )}
          </CardHeader>
          <CardContent className="grid gap-3">
            {activeProgram ? (
              <div className="rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-foreground">
                    {activeProgram.name} (v{activeProgram.version})
                  </p>
                  <StatusBadge
                    tone={activeProgram.enabled ? "success" : "warning"}
                    label={activeProgram.enabled ? "Auto-earn on" : "Paused"}
                  />
                </div>
                <p className="mt-1.5 text-muted-foreground">
                  Rs {(activeProgram.earnPerAmountPaisa / 100).toFixed(0)} = {activeProgram.earnPoints}{" "}
                  {activeProgram.earnPoints === 1 ? "point" : "points"} · Redeem {activeProgram.redeemPoints} pts for Rs{" "}
                  {(activeProgram.rewardAmountPaisa / 100).toFixed(0)}
                </p>
              </div>
            ) : (
              <div className="grid gap-2.5 rounded-xl border border-dashed border-border/80 bg-muted/20 p-3.5 text-xs">
                <p className="text-muted-foreground">
                  No loyalty rule active yet. Enable automatic points at <strong>Rs 100 = 1 point</strong>.
                </p>
                {canManage && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={saveProgram.isPending}
                    onClick={() =>
                      saveProgram.mutate({
                        name: "Cafe Loyalty",
                        earnPoints: 1,
                        earnPerAmountPaisa: 10_000,
                        redeemPoints: 10,
                        rewardAmountPaisa: 5_000,
                        enabled: true,
                      })
                    }
                  >
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    {saveProgram.isPending ? "Enabling…" : "Enable Rs 100 = 1 point"}
                  </Button>
                )}
              </div>
            )}

            {canManage && configuring && (
              <form onSubmit={onSaveProgram} className="grid gap-2.5 rounded-xl border border-border/70 bg-background/60 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Loyalty rule settings
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Field>
                    <FieldLabel htmlFor="loy-earn-npr">Spend (Rs)</FieldLabel>
                    <Input
                      id="loy-earn-npr"
                      type="number"
                      min={1}
                      value={earnPerNpr}
                      onChange={(e) => setEarnPerNpr(e.target.value)}
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="loy-earn-pts">Points earned</FieldLabel>
                    <Input
                      id="loy-earn-pts"
                      type="number"
                      min={1}
                      value={earnPts}
                      onChange={(e) => setEarnPts(e.target.value)}
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="loy-redeem-pts">Redeem pts</FieldLabel>
                    <Input
                      id="loy-redeem-pts"
                      type="number"
                      min={1}
                      value={redeemPts}
                      onChange={(e) => setRedeemPts(e.target.value)}
                      required
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="loy-reward-npr">Reward (Rs)</FieldLabel>
                    <Input
                      id="loy-reward-npr"
                      type="number"
                      min={1}
                      value={rewardNpr}
                      onChange={(e) => setRewardNpr(e.target.value)}
                      required
                    />
                  </Field>
                </div>
                <Button type="submit" size="sm" disabled={saveProgram.isPending}>
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  {saveProgram.isPending ? "Saving…" : "Save rule"}
                </Button>
              </form>
            )}

            {selectedSlug && loyalty.data ? (
              <div className="grid gap-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-muted-foreground">Points balance</span>
                  <p className="font-mono text-xl font-bold">{loyalty.data.pointsBalance} pts</p>
                </div>

                {activeProgram?.enabled && firstOutlet && (
                  <form
                    className="grid gap-2 rounded-lg border border-border/60 bg-muted/20 p-2.5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (parsedPurchaseNpr > 0) awardPoints.mutate(Math.round(parsedPurchaseNpr * 100));
                    }}
                  >
                    <Field>
                      <FieldLabel htmlFor="award-amount">Award points from bill (Rs)</FieldLabel>
                      <div className="flex gap-2">
                        <Input
                          id="award-amount"
                          type="number"
                          min={1}
                          step="any"
                          placeholder="e.g. 250"
                          value={purchaseAmount}
                          onChange={(e) => setPurchaseAmount(e.target.value)}
                        />
                        <Button type="submit" disabled={awardPoints.isPending || previewPoints <= 0}>
                          +{previewPoints} pts
                        </Button>
                      </div>
                    </Field>
                  </form>
                )}

                <div className="grid gap-1.5">
                  {loyalty.data.ledger.map((entry) => (
                    <div key={entry.slug} className="flex items-center justify-between border-t pt-1.5 text-xs">
                      <span>{entry.eventType}</span>
                      <span className="font-mono font-medium">
                        {entry.pointsDelta > 0 ? `+${entry.pointsDelta}` : entry.pointsDelta}
                      </span>
                    </div>
                  ))}
                  {loyalty.data.ledger.length === 0 && (
                    <p className="text-xs text-muted-foreground">No points activity yet.</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Select a customer to view points balance and ledger entries.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
