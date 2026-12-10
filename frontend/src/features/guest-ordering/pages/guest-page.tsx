import { ExternalLayout } from "@/components/common/external-layout";
import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Clock, ShoppingBasket, Trash2, Utensils } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge, type StatusTone } from "@/components/common/status-badge";
import { SurfacePanel, SurfacePanelBody, SurfacePanelHeader } from "@/components/common/surface-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { money } from "@/lib/money";
import { type Product } from "@/features/catalog/types/menu.types";
import { type SaleItem } from "@/features/pos/types/sale.types";
import { ProductDialog, type CartItem } from "@/features/pos/pages/counter-page";
import { errorMessage, hasStatus } from "@/lib/api";
import { guestService } from "@/features/guest-ordering/api/guest.api";

const guestTokenPattern = /^[A-Za-z0-9_-]{43}$/;
type Menu = { outletName: string; tableName: string; products: Product[] };
type GuestSale = { expectedTotalPaisa: number; items: SaleItem[] };
type Tracking = { orderNumber: string | null; paid: boolean; totalPaisa: number; status: string };

function useGuestToken() {
  return useLocation().hash.slice(1);
}

export function GuestMenuPage() {
  const token = useGuestToken();
  return <GuestMenu key={token} token={token} />;
}

function GuestMenu({ token }: { token: string }) {
  const navigate = useNavigate();
  const valid = guestTokenPattern.test(token);
  const menu = useQuery({
    queryKey: ["guest-menu", token],
    enabled: valid,
    retry: false,
    queryFn: ({ signal }) => guestService.getGuestMenu<Menu>(token, signal),
  });
  const [product, setProduct] = useState<Product>();
  const [cart, setCart] = useState<CartItem[]>([]);
  const pending = useRef<{ fingerprint: string; key: string } | null>(null);
  const sending = useRef(false);
  const total = cart.reduce((sum, item) => sum + item.unitPaisa * item.quantity, 0);
  const send = useMutation({
    mutationFn: async (payload: GuestSale) => {
      const fingerprint = JSON.stringify(payload);
      if (pending.current?.fingerprint !== fingerprint) {
        pending.current = { fingerprint, key: crypto.randomUUID() };
      }
      return guestService.submitGuestOrder(token, payload, pending.current.key);
    },
    onSuccess: ({ trackingToken }) => void navigate("/guest/track#" + trackingToken, { replace: true }),
    onSettled: () => {
      sending.current = false;
    },
  });

  function submit() {
    if (sending.current || !cart.length || total > 2_147_483_647) return;
    sending.current = true;
    send.mutate({
      expectedTotalPaisa: total,
      items: cart.map(({ productSlug, quantity, variantSlug, modifierOptionSlugs, notes }) => ({
        productSlug,
        quantity,
        variantSlug,
        modifierOptionSlugs,
        notes,
      })),
    });
  }

  return (
    <ExternalLayout className="max-w-5xl gap-6" brand={menu.data?.outletName ?? "Cafe Pos"} showThemeToggle>
      <PageHeader
        title={menu.data?.tableName ?? "Table menu"}
        subtitle="Browse available items and send your order request to the server."
        icon={<Utensils aria-hidden />}
        badge={menu.data ? <StatusBadge tone="success" dot>Table active</StatusBadge> : undefined}
      />

      {!valid && (
        <ErrorState title="Menu link required" message="Ask your server for your table’s menu link." />
      )}
      {valid && menu.isPending && (
        <div className="grid gap-4 md:grid-cols-2" role="status" aria-label="Loading menu">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
      )}
      {menu.isError && (
        <ErrorState
          title="Could not open this table menu"
          message={errorMessage(menu.error, "Could not open this table menu.")}
          onRetry={() => void menu.refetch()}
        />
      )}

      {menu.data && (
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(15rem,21rem)]">
          <section className="grid gap-4" aria-label="Available products">
            {[...new Set(menu.data.products.map((entry) => entry.category))].map((category) => {
              const items = menu.data.products.filter((item) => item.category === category);
              return (
                <SurfacePanel key={category}>
                  <SurfacePanelHeader title={category} badge={<Badge variant="secondary">{items.length}</Badge>} />
                  <SurfacePanelBody className="grid gap-2.5 sm:grid-cols-2">
                    {items.map((item) => (
                      <Button
                        key={item.slug}
                        type="button"
                        variant="outline"
                        className="h-auto min-h-14 justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-wrap transition-colors hover:border-primary/50 hover:bg-accent"
                        disabled={send.isPending || cart.length >= 40}
                        onClick={() => setProduct(item)}
                      >
                        <span className="font-medium text-foreground">{item.name}</span>
                        <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-primary">
                          {money(item.basePricePaisa)}
                        </span>
                      </Button>
                    ))}
                  </SurfacePanelBody>
                </SurfacePanel>
              );
            })}
            {!menu.data.products.length && (
              <SurfacePanel>
                <EmptyState
                  icon={<Utensils />}
                  title="No menu items available"
                  description="No items are currently available for table ordering."
                />
              </SurfacePanel>
            )}
          </section>

          <SurfacePanel className="md:sticky md:top-5" aria-label="Guest order">
            <SurfacePanelHeader
              title="Your order"
              icon={<ShoppingBasket aria-hidden />}
              badge={cart.length > 0 ? <Badge variant="secondary">{cart.length}</Badge> : undefined}
            />
            <SurfacePanelBody className="grid gap-3.5">
              {!cart.length && (
                <p className="text-sm text-muted-foreground">Choose items from the menu to start your order.</p>
              )}
              {cart.length > 0 && (
                <div className="grid gap-2.5 divide-y divide-border/60">
                  {cart.map((line, index) => (
                    <div key={index} className="flex items-start justify-between gap-2 pt-2.5 first:pt-0 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">
                          {line.name}{" "}
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            ×{line.quantity} · {money(line.unitPaisa)}
                          </span>
                        </p>
                        {line.details.length > 0 && (
                          <p className="mt-0.5 text-xs text-muted-foreground">{line.details.join(", ")}</p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${line.name}`}
                        disabled={send.isPending}
                        onClick={() => setCart((items) => items.filter((_, i) => i !== index))}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-border/70 pt-3">
                <span className="text-sm font-medium text-muted-foreground">Estimated total</span>
                <span className="font-mono text-lg font-semibold tabular-nums">{money(total)}</span>
              </div>

              {send.isError && (
                <p role="alert" className="text-sm text-destructive">
                  {errorMessage(send.error, "Could not confirm whether the request was received. Retry the same order.")}
                </p>
              )}
              {send.isError && hasStatus(send.error, 409) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCart([]);
                    send.reset();
                    void menu.refetch();
                  }}
                >
                  Reload menu and clear cart
                </Button>
              )}
              <Button type="button" size="lg" disabled={send.isPending || !cart.length} onClick={submit}>
                {send.isPending ? "Sending…" : "Send to server"}
              </Button>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Staff confirm your request before preparation. Pay at the café.
              </p>
            </SurfacePanelBody>
          </SurfacePanel>
        </div>
      )}

      {product && (
        <ProductDialog
          product={product}
          close={() => setProduct(undefined)}
          add={(item) => {
            setCart((items) => [...items, item]);
            setProduct(undefined);
          }}
        />
      )}
    </ExternalLayout>
  );
}

export function GuestTrackingPage() {
  const token = useGuestToken();
  const valid = guestTokenPattern.test(token);
  const status = useQuery<Tracking>({
    queryKey: ["guest-tracking", token],
    enabled: valid,
    retry: false,
    refetchInterval: (query) => (query.state.error ? false : 7_000),
    queryFn: ({ signal }) => guestService.getGuestTracking<Tracking>(token, signal),
  });
  const labels: Record<string, { label: string; tone: StatusTone }> = {
    submitted: { label: "Waiting for staff", tone: "warning" },
    accepted: { label: "Confirmed", tone: "info" },
    handed_over: { label: "Handed over", tone: "success" },
    rejected: { label: "Declined", tone: "danger" },
  };
  const currentStatus = status.data ? (labels[status.data.status] ?? { label: status.data.status, tone: "neutral" as StatusTone }) : null;

  return (
    <ExternalLayout className="content-center" showThemeToggle>
      <PageHeader
        title="Order status"
        subtitle="Live updates from the café team."
        icon={<Clock aria-hidden />}
      />
      {!valid && (
        <ErrorState title="Tracking link missing" message="Open the tracking link from your order." />
      )}
      {valid && status.isPending && (
        <Skeleton className="h-40 rounded-xl" role="status" aria-label="Checking your order" />
      )}
      {status.isError && (
        <ErrorState
          title="Could not check the order"
          message={errorMessage(status.error, "Could not check the order.")}
          onRetry={() => void status.refetch()}
        />
      )}
      {status.data && currentStatus && (
        <SurfacePanel>
          <SurfacePanelBody className="grid gap-4" aria-live="polite">
            <div role="status" className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge tone={currentStatus.tone} dot>{currentStatus.label}</StatusBadge>
              <StatusBadge tone={status.data.paid ? "success" : "neutral"}>
                {status.data.paid ? "Paid" : "Pay at café"}
              </StatusBadge>
            </div>
            {status.data.orderNumber && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Order reference</p>
                <p className="mt-0.5 font-display text-2xl font-semibold tracking-tight">
                  Order {status.data.orderNumber}
                </p>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-border/70 pt-3">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="font-mono text-xl font-semibold tabular-nums">
                {money(status.data.totalPaisa)}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {status.data.paid
                ? "Paid at the café."
                : "Pay at the café after staff confirm your request."}
            </p>
          </SurfacePanelBody>
        </SurfacePanel>
      )}
    </ExternalLayout>
  );
}
