import { NativeSelect,NativeSelectOption } from "@/components/ui/native-select";
import { useRef,useState,type FormEvent } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { Link,useNavigate } from "react-router-dom";
import { apiErrorCode } from "@/lib/api-error";
import { Award,Banknote,CalendarClock,Coffee,ExternalLink,LayoutGrid,List,Plus,ReceiptText,Search,ShoppingBasket,Soup } from "lucide-react";
import { StatusBadge } from "@/components/data-display/status-badge";
import { billingService } from "@/features/billing/api/billing.api";
import type { BillSummary } from "@/features/billing/types/billing.types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip,TooltipContent,TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Field,FieldGroup,FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { customersService } from "@/features/customers/api/customers.api";
import type { Session } from "@/features/auth/types/session.types";
import { canSell } from "@/features/pos/utils/counter-access";
import { money,parseCash } from "@/lib/money";
import { useCounterCommand,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { type Product } from "@/features/catalog/types/menu.types";
import { type Receipt } from "@/features/billing/types/receipt.types";
import { type Register } from "@/features/cash-register/types/register.types";
import { type Sale } from "@/features/pos/types/sale.types";
import { DrawerControl } from "@/features/cash-register/components/drawer-control";
import { BillPlan,type Plan } from "@/features/billing/components/bill-plan";
import type { BillResult } from "@/features/billing/types/billing.types";
import { HeldOrders,type HeldOrder } from "@/features/orders/components/held-orders";
import { ChoiceField,OperationDialog,TextField } from "@/components/dialogs/operation-dialog";
import { ReceiptDialog } from "@/features/billing/components/receipt-dialog";

export type CartItem = Sale["items"][number] & { key: string; name: string; details: string[]; unitPaisa: number };
type FloorTable = { slug: string; name: string; seats: number; partySize: number; version: number };
type PendingSale = { key: string; sale: Sale };
type BillingInput = Omit<Plan, "groups"> & {
  expectedSubtotalPaisa: number; items: Sale["items"]; channel: Sale["channel"]; heldOrderSlug?: string;
  groups?: { itemIndex: number; quantity: number }[][];
};
type PendingBill = { key: string; body: BillingInput };
const declinedBills = new Set([
  "INVALID_INPUT", "PRICE_CHANGED", "MENU_CHANGED", "STOCK_BALANCE", "STOCK_SCOPE", "SALE_LIMIT",
  "INVALID_BILL_ALLOCATION", "UNALLOCATED_ITEMS", "BILL_LIMIT", "ADJUSTMENT_REASON", "HELD_ORDER_RESOLVED",
]);
const declinedSales = new Set([
  "INVALID_INPUT", "DRAWER_NOT_FOUND", "DRAWER_NOT_OPEN", "DRAWER_LIMIT",
  "INSUFFICIENT_TENDER", "MENU_CHANGED", "PRICE_CHANGED", "SALE_LIMIT", "STOCK_BALANCE", "STOCK_SCOPE", "HELD_ORDER_RESOLVED",
]);

function recoverSale(storageKey: string): PendingSale | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") as PendingSale | null;
    return value && typeof value.key === "string" && Array.isArray(value.sale?.items) ? value : null;
  } catch { return null; }
}

function recoverBill(storageKey: string): PendingBill | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") as PendingBill | null;
    return value && typeof value.key === "string" && Array.isArray(value.body?.items) ? value : null;
  } catch { return null; }
}

function savePending(storageKey: string, value: PendingSale | PendingBill | null) {
  try {
    if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
    else sessionStorage.removeItem(storageKey);
  } catch {
    // Keep the in-flight order in memory when browser storage is unavailable.
  }
}

export function CounterPage({ session, outlet }: { session: Session; outlet: string }) {
  const navigate = useNavigate();
  const [scheduling, setScheduling] = useState(false);
  const [billingOpen, setBillingOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [menuView, setMenuView] = useState<"card" | "list">("card");
  const [selectedCustomerSlug, setSelectedCustomerSlug] = useState("");
  const [loyaltyNotice, setLoyaltyNotice] = useState("");
  const queryClient = useQueryClient();
  const [selectedRegister, setSelectedRegister] = useState("");
  const [customize, setCustomize] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [heldOrder, setHeldOrder] = useState<HeldOrder | null>(null);
  const [channel, setChannel] = useState<"counter" | "takeaway">("counter");
  const [serviceMode, setServiceMode] = useState<"counter" | "takeaway" | "dine_in">("counter");
  const [selectedTableSlug, setSelectedTableSlug] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [tableNotice, setTableNotice] = useState("");
  const [cash, setCash] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [lastReceipt, setLastReceipt] = useState<Receipt | null>(null);
  const storageKey = `cafe-pos:cash-sale:${session.businessSlug}:${session.userSlug}:${outlet}`;
  const [pending, setPending] = useState(() => recoverSale(storageKey));
  const billStorage = storageKey + ":billing";
  const [pendingBill, setPendingBill] = useState(() => recoverBill(billStorage));
  const submitting = useRef(false);

  const allowedToSell = canSell(session);
  const canTakeTableOrder =
    session.permissions.includes("floor.view")
    && session.permissions.includes("order.create")
    && session.permissions.includes("order.send");
  const menu = useCounterQuery<Product[]>(session, outlet, "/counter/menu", allowedToSell);
  const registers = useCounterQuery<Register[]>(session, outlet, "/counter/registers", true, 10_000);
  const tablesQuery = useCounterQuery<FloorTable[]>(session, outlet, "/floor/tables", canTakeTableOrder, 10_000);
  const customersQuery = useQuery({
    queryKey: ["customers", session.businessSlug],
    enabled: allowedToSell,
    queryFn: ({ signal }) => customersService.listCustomers(undefined, signal),
  });
  const loyaltyProgramsQuery = useQuery({
    queryKey: ["loyalty-programs", session.businessSlug],
    enabled: allowedToSell,
    queryFn: ({ signal }) => customersService.listLoyaltyPrograms(signal),
  });
  const activeLoyalty = loyaltyProgramsQuery.data?.find((p) => p.enabled);
  const canViewBills = session.permissions.includes("bill.view");
  const openBillsQuery = useQuery({
    queryKey: ["pos", "open-bills", session.businessSlug, outlet],
    enabled: allowedToSell && canViewBills,
    refetchInterval: 10_000,
    queryFn: ({ signal }) => billingService.listBills<BillSummary>(outlet, "limit=15&compact=true", signal),
  });
  const openBills = (openBillsQuery.data?.data ?? []).filter((b) => b.remainingPaisa > 0 && !b.receipt);
  const settleBillMutation = useCounterCommand<{ slug?: string; bill?: { version: number; remainingPaisa: number } }>(session, outlet);
  const [settlingBillSlug, setSettlingBillSlug] = useState<string | null>(null);
  const [billSettleNotice, setBillSettleNotice] = useState("");
  const sale = useCounterCommand<Receipt>(session, outlet);
  const bill = useCounterCommand<BillResult>(session, outlet);
  const tableOrder = useCounterCommand<{ slug: string }>(session, outlet);

  const register = registers.data?.find((item) => item.slug === selectedRegister) ?? registers.data?.[0];
  const canSeat = session.permissions.includes("floor.seat");
  const floorTables = (tablesQuery.data ?? []).filter((table) => canSeat || table.partySize > 0);
  const selectedTable = floorTables.find((t) => t.slug === selectedTableSlug) ?? floorTables[0];
  const drawer = register?.drawer;
  const total = cart.reduce((sum, line) => sum + line.quantity * line.unitPaisa, 0);
  const itemCount = cart.reduce((count, line) => count + line.quantity, 0);
  const tender = parseCash(cash);
  const locked = Boolean(pending || pendingBill) || sale.isPending || bill.isPending || tableOrder.isPending;
  const ready = drawer?.status === "open" && cart.length > 0 && total <= 2_147_483_647 && tender !== null && tender >= total;
  const products = menu.data ?? [];
  const categories = [...new Set(products.map((product) => product.category))];
  const needle = search.trim().toLowerCase();
  const matching = products.filter((product) => (!category || product.category === category)
    && `${product.name} ${product.category}`.toLowerCase().includes(needle));

  function updateQuantity(key: string, quantity: number) {
    if (locked || quantity > 99) return;
    setCart((items) => quantity < 1 ? items.filter((item) => item.key !== key)
      : items.map((item) => item.key === key ? { ...item, quantity } : item));
  }

  async function settleOpenBillCash(billSummary: BillSummary) {
    if (!register?.drawer || billSummary.availablePaisa <= 0 || settlingBillSlug) return;
    setSettlingBillSlug(billSummary.slug);
    setBillSettleNotice("");
    try {
      const detail = await billingService.getBill<{ slug: string; version: number; availablePaisa: number; remainingPaisa: number }>(
        outlet,
        billSummary.slug
      );
      if (detail.availablePaisa <= 0) return;
      const tenderRes = await settleBillMutation.mutateAsync({
        endpoint: `/billing/bills/${detail.slug}/tenders`,
        body: {
          expectedVersion: detail.version,
          method: "cash",
          amountPaisa: detail.availablePaisa,
          drawerSlug: register.drawer.slug,
          receivedPaisa: detail.availablePaisa,
        },
      });
      const nextVersion = tenderRes.bill?.version ?? detail.version + 1;
      const nextRemaining = tenderRes.bill?.remainingPaisa ?? Math.max(0, detail.remainingPaisa - detail.availablePaisa);
      if (nextRemaining === 0 && session.permissions.includes("invoice.issue")) {
        const rec = await settleBillMutation.mutateAsync({
          endpoint: `/billing/bills/${detail.slug}/receipt`,
          body: { expectedVersion: nextVersion },
        });
        setBillSettleNotice(`Order ${billSummary.orderNumber} · Bill ${billSummary.position} paid & receipt issued.`);
        if (rec.slug && session.permissions.includes("invoice.view")) {
          const fullReceipt = await billingService.getReceipt<Receipt>(outlet, rec.slug);
          setReceipt(fullReceipt);
          setLastReceipt(fullReceipt);
        }
      } else {
        setBillSettleNotice(`Cash payment recorded for Order ${billSummary.orderNumber}.`);
      }
      void openBillsQuery.refetch();
    } catch {
      // handled by settleBillMutation.error
    } finally {
      setSettlingBillSlug(null);
    }
  }

  function addItem(item: CartItem) {
    if (locked) return;
    setCart((items) => {
      const same = items.find((line) => line.key === item.key);
      if (!same) return items.length < 40 ? [...items, item] : items;
      return items.map((line) => line.key === item.key ? { ...line, quantity: Math.min(99, line.quantity + item.quantity) } : line);
    });
    setCustomize(null);
  }

  const items = cart.map(({ productSlug, quantity, variantSlug, modifierOptionSlugs, notes }) =>
    ({ productSlug, quantity, variantSlug, modifierOptionSlugs, notes }));

  function restore(order: HeldOrder) {
    const restored: CartItem[] = [];
    for (const [index, line] of order.items.entries()) {
      const product = products.find(({ slug }) => slug === line.productSlug);
      const variant = product?.variants.find(({ slug }) => slug === line.variantSlug);
      const modifiers = product?.modifiers.filter(({ slug }) => line.modifierOptionSlugs.includes(slug)) ?? [];
      if (!product || (line.variantSlug && !variant) || modifiers.length !== line.modifierOptionSlugs.length) {
        return "An item or option in this cart is unavailable. Update the menu or discard the hold.";
      }
      restored.push({
        ...line, key: order.slug + ":" + index, name: product.name,
        unitPaisa: (variant?.pricePaisa ?? product.basePricePaisa) + modifiers.reduce((sum, extra) => sum + extra.pricePaisa, 0),
        details: [variant?.name, ...modifiers.map(({ name }) => name), line.notes].filter((value): value is string => Boolean(value)),
      });
    }
    setHeldOrder(order);
    setCart(restored);
  }

  function charge() {
    if (submitting.current || pendingBill || sale.isPending || (!pending && (!ready || !drawer || tender === null))) return;
    const attempt = pending ?? {
      key: crypto.randomUUID(),
      sale: {
        drawerSlug: drawer!.slug, heldOrderSlug: heldOrder?.slug, channel, expectedTotalPaisa: total, tenderedPaisa: tender!, items,
      },
    };
    submitting.current = true;
    savePending(storageKey, attempt);
    setPending(attempt);
    sale.mutate({ endpoint: "/counter/sales", body: attempt.sale, key: attempt.key }, {
      onSuccess: (next) => {
        const customerSlug = selectedCustomerSlug;
        const saleAmountPaisa = attempt.sale.expectedTotalPaisa;
        savePending(storageKey, null);
        setPending(null);
        setReviewing(false);
        setCash("");
        setChannel("counter");
        setCart([]);
        setHeldOrder(null);
        setSelectedCustomerSlug("");
        setReceipt(next);
        setLastReceipt(next);
        if (customerSlug && activeLoyalty?.enabled && saleAmountPaisa > 0) {
          void customersService
            .awardLoyaltyPoints(outlet, {
              customerSlug,
              billSlug: next.slug,
              eligibleAmountPaisa: saleAmountPaisa,
            })
            .then((res) => {
              const pts = res.pointsAwarded;
              if (pts > 0) {
                setLoyaltyNotice(`+${pts} loyalty point${pts === 1 ? "" : "s"} awarded (balance: ${res.pointsBalance} pts).`);
                void queryClient.invalidateQueries({ queryKey: ["customer-loyalty", session.businessSlug, customerSlug] });
              }
            })
            .catch(() => {});
        }
      },
      onError: (error) => {
        const code = apiErrorCode(error);
        if (code && declinedSales.has(code)) {
          savePending(storageKey, null);
          setPending(null);
          void menu.refetch();
          void registers.refetch();
        }
      },
      onSettled: () => { submitting.current = false; },
    });
  }

  async function sendToTable() {
    if (!selectedTable || !cart.length || submitting.current || tableOrder.isPending) return;
    submitting.current = true;
    setTableNotice("");
    tableOrder.reset();
    try {
      let targetVersion = selectedTable.version;
      const needsSeat = selectedTable.partySize === 0;
      if (needsSeat) {
        const guests = Math.max(1, Math.min(selectedTable.seats, partySize || 1));
        await tableOrder.mutateAsync({
          endpoint: `/floor/tables/${selectedTable.slug}/seat`,
          body: { expectedVersion: selectedTable.version, partySize: guests },
        });
        targetVersion = selectedTable.version + 1;
      }
      await tableOrder.mutateAsync({
        endpoint: `/floor/tables/${selectedTable.slug}/orders`,
        body: {
          expectedTableVersion: targetVersion,
          expectedTotalPaisa: total,
          items,
        },
      });
      setCart([]);
      setHeldOrder(null);
      setCash("");
      setTableNotice(
        needsSeat
          ? `Order sent to ${selectedTable.name} and marked Occupied.`
          : `New round added to ${selectedTable.name}.`,
      );
      void tablesQuery.refetch();
    } finally {
      submitting.current = false;
    }
  }

  function createBilling(plan?: Plan) {
    if (submitting.current || pending || bill.isPending || (!pendingBill && !plan)) return;
    const attempt: PendingBill = pendingBill ?? {
      key: crypto.randomUUID(),
      body: {
        expectedSubtotalPaisa: total, items, channel, heldOrderSlug: heldOrder?.slug,
        discountPaisa: plan?.discountPaisa, chargePaisa: plan?.chargePaisa, reason: plan?.reason,
        groups: plan?.groups?.map((group) => group.map(({ key, quantity }) => ({ itemIndex: Number(key), quantity }))),
      },
    };
    submitting.current = true;
    savePending(billStorage, attempt);
    setPendingBill(attempt);
    bill.mutate({ endpoint: "/billing/counter-orders", body: attempt.body, key: attempt.key }, {
      onSuccess: (result) => {
        savePending(billStorage, null);
        setPendingBill(null);
        setCart([]);
        setHeldOrder(null);
        setCash("");
        setBillingOpen(false);
        void navigate("/outlets/" + outlet + "/billing?orderSlug=" + result.orderSlug);
      },
      onError: (error) => {
        const code = apiErrorCode(error);
        if (code && declinedBills.has(code)) {
          savePending(billStorage, null);
          setPendingBill(null);
          void menu.refetch();
        } else {
          setBillingOpen(false);
        }
      },
      onSettled: () => { submitting.current = false; },
    });
  }

  return (
    <div className="grid gap-4">
      {registers.isPending && <p role="status">Loading registers…</p>}
      {registers.isError && <div role="alert" className="flex flex-wrap items-center gap-2"><p className="text-destructive">{errorMessage(registers.error, "Could not load registers.")}</p><Button type="button" variant="outline" onClick={() => void registers.refetch()}>Retry</Button></div>}
      {registers.isSuccess && !register && <p className="rounded-lg border bg-card p-4">No register is configured for this outlet.</p>}
      {(registers.data?.length ?? 0) > 1 && <Field className="max-w-xs">
        <FieldLabel htmlFor="counter-register">Register</FieldLabel>
        <NativeSelect id="counter-register" className="w-full max-w-full" disabled={locked} value={register?.slug ?? ""} onChange={(event) => setSelectedRegister(event.target.value)}>
          {registers.data?.map((item) => <NativeSelectOption key={item.slug} value={item.slug}>{item.name}</NativeSelectOption>)}
        </NativeSelect>
      </Field>}
      {register && <DrawerControl session={session} outlet={outlet} register={register} />}
      {allowedToSell && canViewBills && openBills.length > 0 && (
        <section aria-label="Remaining bills" className="grid gap-2.5 rounded-xl border border-border/70 bg-card/70 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ReceiptText className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Remaining bills ({openBills.length})</h2>
            </div>
            <Link to={`/outlets/${outlet}/billing`} className="text-xs font-medium text-primary hover:underline">
              View all bills
            </Link>
          </div>
          {billSettleNotice && (
            <p role="status" className="rounded-lg border border-status-success-border bg-status-success-bg px-3 py-2 text-xs text-status-success-fg">
              {billSettleNotice}
            </p>
          )}
          {settleBillMutation.isError && (
            <p role="alert" className="text-xs text-destructive">
              {errorMessage(settleBillMutation.error, "Could not settle bill.")}
            </p>
          )}
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {openBills.map((b) => (
              <li key={b.slug} className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium">Order {b.orderNumber} · Bill {b.position}</p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="font-mono text-muted-foreground">{money(b.remainingPaisa)} due</span>
                    <StatusBadge tone={b.pendingPaisa > 0 ? "warning" : "neutral"} label={b.pendingPaisa > 0 ? "Pending" : "Open"} className="text-[10px]" />
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {b.availablePaisa > 0 && register?.drawer && session.permissions.includes("payment.capture_cash") && (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            size="icon-sm"
                            disabled={settlingBillSlug === b.slug}
                            aria-label={`Pay cash for Order ${b.orderNumber}`}
                            onClick={() => void settleOpenBillCash(b)}
                          >
                            <Banknote className="size-3.5" aria-hidden="true" />
                          </Button>
                        }
                      />
                      <TooltipContent>Pay cash &amp; receipt ({money(b.availablePaisa)})</TooltipContent>
                    </Tooltip>
                  )}
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Link
                          to={`/outlets/${outlet}/billing?orderSlug=${b.orderSlug}`}
                          aria-label={`Open Order ${b.orderNumber} in billing`}
                          className="inline-flex size-8 items-center justify-center rounded-lg border border-input bg-background hover:bg-muted"
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </Link>
                      }
                    />
                    <TooltipContent>Open in billing</TooltipContent>
                  </Tooltip>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {allowedToSell && <div className="grid min-w-0 items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(17rem,20rem)]">
        <section aria-label="Counter menu" className="@container grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Menu</h2>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input type="search" aria-label="Search menu" placeholder="Search menu" className="h-10 pl-9" value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <div className="inline-flex items-center rounded-lg border border-input bg-card p-0.5" role="group" aria-label="Product layout">
                <Tooltip>
                  <TooltipTrigger render={<Button type="button" size="icon-sm" variant={menuView === "card" ? "default" : "ghost"} aria-label="Card view" aria-pressed={menuView === "card"} onClick={() => setMenuView("card")}><LayoutGrid className="size-4" aria-hidden /></Button>} />
                  <TooltipContent>Card view</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger render={<Button type="button" size="icon-sm" variant={menuView === "list" ? "default" : "ghost"} aria-label="List view" aria-pressed={menuView === "list"} onClick={() => setMenuView("list")}><List className="size-4" aria-hidden /></Button>} />
                  <TooltipContent>List view</TooltipContent>
                </Tooltip>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Menu categories">
            {["", ...categories].map((name) => <Button key={name} type="button" aria-pressed={category === name} variant={category === name ? "default" : "outline"} onClick={() => setCategory(name)}>{name || "All items"}</Button>)}
          </div>
          {menu.isPending && <p role="status">Loading menu…</p>}
          {menu.isError && <div role="alert" className="grid justify-items-start gap-2"><p className="text-destructive">{errorMessage(menu.error, "Could not load the menu.")}</p><Button type="button" variant="outline" onClick={() => void menu.refetch()}>Retry menu</Button></div>}
          {menu.isSuccess && matching.length === 0 && <p className="rounded-lg border bg-card p-4 text-muted-foreground">No menu items match.</p>}
          {menuView === "card" ? (
            <div className="grid grid-cols-2 gap-2 @xl:grid-cols-3 @3xl:grid-cols-4">
              {matching.map((product) => {
                const Icon = product.category === "Coffee" || product.category === "Cold drinks" ? Coffee : Soup;
                return <button key={product.slug} aria-label={`Add ${product.name}`} type="button" disabled={locked || cart.length >= 40} onClick={() => setCustomize(product)} className="menu-key">
                  <div className="flex items-start justify-between gap-2">
                    <span className="menu-key-icon"><Icon aria-hidden /></span>
                    <Plus className="size-4 text-primary" aria-hidden />
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <span className="break-words text-sm font-semibold">{product.name}</span>
                    <span className="text-sm font-medium tabular-nums text-muted-foreground">{money(product.basePricePaisa)}</span>
                  </div>
                </button>;
              })}
            </div>
          ) : (
            <div className="divide-y overflow-hidden rounded-xl border bg-card">
              {matching.map((product) => {
                const Icon = product.category === "Coffee" || product.category === "Cold drinks" ? Coffee : Soup;
                return <button key={product.slug} aria-label={`Add ${product.name}`} type="button" disabled={locked || cart.length >= 40} onClick={() => setCustomize(product)} className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-accent disabled:opacity-60">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Icon className="size-4" aria-hidden /></span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{product.name}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span>{product.category}</span>
                        {product.variants.length > 0 && <Badge variant="secondary" className="text-[11px]">{product.variants.length} sizes</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-sm font-medium tabular-nums">{money(product.basePricePaisa)}</span>
                    <span className="grid size-8 place-items-center rounded-md border bg-background text-primary"><Plus className="size-4" aria-hidden /></span>
                  </div>
                </button>;
              })}
            </div>
          )}
        </section>
        <section aria-label="Order cart" className="operation-panel grid gap-3 p-4 @4xl:sticky @4xl:top-20">
          <div className="operation-heading">
            <h2 className="flex items-center gap-2.5"><ShoppingBasket className="size-5 text-primary" aria-hidden /> Order cart</h2>
            {itemCount > 0 && <Badge variant="secondary">{itemCount} {itemCount === 1 ? "item" : "items"}</Badge>}
          </div>
          {session.permissions.includes("order.edit") && <HeldOrders session={session} outlet={outlet} items={items} active={heldOrder}
            disabled={locked} restore={restore} saved={() => { setCart([]); setCash(""); }}
            clear={() => { setHeldOrder(null); setCart([]); setCash(""); }} />}
          {locked && pending && <div role="status" className="grid gap-2 rounded-lg border bg-secondary p-3 text-sm">
            <p>Confirm the result of the previous cash sale before starting another. Retrying uses the same sale reference.</p>
            <Button type="button" disabled={sale.isPending} onClick={charge}>{sale.isPending ? "Checking sale…" : "Retry same sale"}</Button>
          </div>}
          {pendingBill && !billingOpen && <div role="status" className="grid gap-2 rounded-lg border bg-secondary p-3 text-sm">
            <p>Check the previous order before starting another. Retrying uses the same order reference.</p>
            {bill.isError && <p>{errorMessage(bill.error, "The order could not be confirmed yet.")}</p>}
            <Button type="button" disabled={bill.isPending} onClick={() => createBilling()}>{bill.isPending ? "Checking order…" : "Retry same order"}</Button>
          </div>}
          {!cart.length && !pending && !pendingBill && <p className="text-sm text-muted-foreground">Add menu items to start the order.</p>}
          {cart.length > 0 && <ul className="grid gap-2 border-b pb-3">
            {cart.map((item) => <li key={item.key} className="grid gap-1 text-sm">
              <div className="flex min-w-0 justify-between gap-2"><span className="font-medium">{item.name}</span><span className="shrink-0 tabular-nums">{money(item.quantity * item.unitPaisa)}</span></div>
              {item.details.length > 0 && <p className="break-words text-xs text-muted-foreground">{item.details.join(", ")}</p>}
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" type="button" aria-label={`Decrease ${item.name} quantity`} disabled={locked} onClick={() => updateQuantity(item.key, item.quantity - 1)}>−</Button>
                <Input
                  type="number"
                  min={1}
                  max={99}
                  aria-label={`${item.name} quantity`}
                  disabled={locked}
                  className="h-8 w-14 px-1 text-center font-mono tabular-nums"
                  value={item.quantity}
                  onChange={(event) => {
                    const parsed = Number.parseInt(event.target.value, 10);
                    if (Number.isFinite(parsed) && parsed >= 1) {
                      updateQuantity(item.key, Math.min(99, parsed));
                    }
                  }}
                />
                <Button variant="outline" size="sm" type="button" aria-label={`Increase ${item.name} quantity`} disabled={locked || item.quantity >= 99} onClick={() => updateQuantity(item.key, item.quantity + 1)}>+</Button>
                <Button variant="ghost" size="sm" type="button" aria-label={`Remove ${item.name}`} disabled={locked} onClick={() => updateQuantity(item.key, 0)}>Remove</Button>
              </div>
            </li>)}
          </ul>}
          <div className="flex justify-between gap-2 font-semibold tabular-nums"><span>Total</span><span>{money(pending?.sale.expectedTotalPaisa ?? pendingBill?.body.expectedSubtotalPaisa ?? total)}</span></div>
          {!pending && (
            <Field>
              <FieldLabel htmlFor="counter-customer">Customer (loyalty)</FieldLabel>
              <NativeSelect
                id="counter-customer"
                className="w-full max-w-full"
                disabled={locked}
                value={selectedCustomerSlug}
                onChange={(event) => {
                  setSelectedCustomerSlug(event.target.value);
                  setLoyaltyNotice("");
                }}
              >
                <NativeSelectOption value="">Walk-in guest</NativeSelectOption>
                {(customersQuery.data ?? []).map((c) => (
                  <NativeSelectOption key={c.slug} value={c.slug}>
                    {c.name}{c.phone ? ` · ${c.phone}` : ""}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {selectedCustomerSlug && activeLoyalty?.enabled && total > 0 && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-primary">
                  <Award className="size-3.5" aria-hidden="true" />
                  Auto-earn: +{Math.floor(total / activeLoyalty.earnPerAmountPaisa) * activeLoyalty.earnPoints} pts
                  (Rs {(activeLoyalty.earnPerAmountPaisa / 100).toFixed(0)} = {activeLoyalty.earnPoints} pt)
                </p>
              )}
            </Field>
          )}
          {loyaltyNotice && (
            <p role="status" className="rounded-lg border border-status-success-border bg-status-success-bg px-3 py-2 text-xs text-status-success-fg">
              {loyaltyNotice}
            </p>
          )}
          <Field>
            <FieldLabel htmlFor="sale-service">Service</FieldLabel>
            <NativeSelect
              id="sale-service"
              className="w-full max-w-full"
              disabled={locked}
              value={pending ? pending.sale.channel : serviceMode}
              onChange={(event) => {
                const next = event.target.value;
                setTableNotice("");
                if (next === "dine_in") {
                  setServiceMode("dine_in");
                } else {
                  const nextChannel = next === "takeaway" ? "takeaway" : "counter";
                  setServiceMode(nextChannel);
                  setChannel(nextChannel);
                }
              }}
            >
              <NativeSelectOption value="counter">Counter</NativeSelectOption>
              <NativeSelectOption value="takeaway">Takeaway</NativeSelectOption>
              {canTakeTableOrder && <NativeSelectOption value="dine_in">Dine-in (Table)</NativeSelectOption>}
            </NativeSelect>
          </Field>
          {serviceMode === "dine_in" && !pending ? (
            <>
              <Field>
                <FieldLabel htmlFor="dine-in-table">Table</FieldLabel>
                <NativeSelect
                  id="dine-in-table"
                  className="w-full max-w-full"
                  disabled={locked || !floorTables.length}
                  value={selectedTable?.slug ?? ""}
                  onChange={(event) => {
                    const nextSlug = event.target.value;
                    setSelectedTableSlug(nextSlug);
                    const nextTable = floorTables.find((t) => t.slug === nextSlug);
                    if (nextTable) {
                      setPartySize((prev) => Math.max(1, Math.min(nextTable.seats, prev || 2)));
                    }
                  }}
                >
                  {floorTables.map((t) => (
                    <NativeSelectOption key={t.slug} value={t.slug}>
                      {t.name} · {t.partySize > 0 ? `Occupied (${t.partySize} guests)` : `Available (${t.seats} seats)`}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              {selectedTable && selectedTable.partySize === 0 && (
                <Field>
                  <FieldLabel htmlFor="dine-in-guests">Guests (max {selectedTable.seats})</FieldLabel>
                  <Input
                    id="dine-in-guests"
                    type="number"
                    min={1}
                    max={selectedTable.seats}
                    className="h-10"
                    disabled={locked}
                    value={partySize}
                    onChange={(event) => setPartySize(Math.max(1, Math.min(selectedTable.seats, Number(event.target.value) || 1)))}
                  />
                </Field>
              )}
              {tableOrder.isError && (
                <p role="alert" className="text-sm text-destructive">
                  {errorMessage(tableOrder.error, "Could not send order to table.")}
                </p>
              )}
              {tableNotice && (
                <p role="status" className="rounded-lg border border-status-success-border bg-status-success-bg px-3 py-2 text-xs text-status-success-fg">
                  {tableNotice}
                </p>
              )}
              <Button
                type="button"
                className="h-11"
                disabled={locked || !cart.length || !selectedTable || total > 2_147_483_647}
                onClick={() => { void sendToTable(); }}
              >
                {tableOrder.isPending
                  ? "Sending to table…"
                  : selectedTable
                    ? selectedTable.partySize === 0
                      ? `Send to ${selectedTable.name} & mark occupied`
                      : `Add round to ${selectedTable.name}`
                    : "No occupied tables available"}
              </Button>
            </>
          ) : (
            <>
              <Field>
                <FieldLabel htmlFor="tender-cash">Cash received (NPR)</FieldLabel>
                <Input id="tender-cash" type="text" inputMode="decimal" className="h-10" value={pending ? (pending.sale.tenderedPaisa / 100).toFixed(2) : cash} disabled={locked} onChange={(event) => setCash(event.target.value)} />
                {!pending && cart.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Button type="button" size="xs" variant="outline" disabled={locked} onClick={() => setCash((total / 100).toFixed(2))}>
                      Exact ({money(total)})
                    </Button>
                    {[500, 1000, 2000].map((npr) => (
                      <Button key={npr} type="button" size="xs" variant="outline" disabled={locked} onClick={() => setCash(String(npr))}>
                        Rs {npr}
                      </Button>
                    ))}
                  </div>
                )}
              </Field>
              {tender !== null && tender >= total && !pending && <p className="text-sm text-muted-foreground">Change {money(tender - total)}</p>}
              {sale.isError && !reviewing && <p role="alert" className="text-sm text-destructive">{errorMessage(sale.error, "Could not confirm the sale.")}</p>}
              {!pending && <Button type="button" className="h-11" disabled={!ready || locked} onClick={() => { sale.reset(); setReviewing(true); }}>
                <ReceiptText data-icon="inline-start" aria-hidden /> Review cash sale
              </Button>}
              {session.permissions.includes("bill.create") && <Button type="button" variant="outline" disabled={locked || !cart.length || bill.isPending}
                onClick={() => { bill.reset(); setBillingOpen(true); }}>Pay online / card / split</Button>}
              <Button type="button" variant="outline" disabled={locked || !cart.length || total > 2_147_483_647}
                onClick={() => setScheduling(true)}><CalendarClock data-icon="inline-start" aria-hidden /> Schedule pickup or delivery</Button>
              {lastReceipt && <Button type="button" variant="ghost" onClick={() => setReceipt(lastReceipt)}>View last receipt</Button>}
            </>
          )}
        </section>
      </div>}
      {customize && <ProductDialog key={customize.slug} product={customize} close={() => setCustomize(null)} add={addItem} />}
      <Dialog open={reviewing} onOpenChange={(open) => { if (!sale.isPending) setReviewing(open); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record cash sale</DialogTitle>
            <DialogDescription>Confirm the cash has been received. This sends the order to preparation and issues a receipt.</DialogDescription>
          </DialogHeader>
          <dl className="grid gap-2 text-sm tabular-nums">
            <div className="flex justify-between"><dt>Sale total</dt><dd>{money(total)}</dd></div>
            <div className="flex justify-between"><dt>Cash received</dt><dd>{money(tender ?? 0)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Change to give</dt><dd>{money(Math.max(0, (tender ?? 0) - total))}</dd></div>
          </dl>
          {sale.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(sale.error, "Could not confirm the sale. Retry the same sale before accepting it again.")}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={sale.isPending} onClick={() => setReviewing(false)}>Back</Button>
            <Button type="button" disabled={sale.isPending || (!ready && !pending)} onClick={charge}>
              {sale.isPending ? "Recording…" : pending ? "Retry same sale" : "Confirm cash sale"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {scheduling && <ScheduleDialog session={session} outlet={outlet} items={items} total={total} hold={heldOrder?.slug}
        close={() => setScheduling(false)} done={() => {
          setScheduling(false);
          setCart([]);
          setHeldOrder(null);
          setCash("");
          if (session.permissions.includes("order.view")) void navigate("/outlets/" + outlet + "/fulfillment");
        }} />}
      {billingOpen && <BillPlan items={cart.map((item, index) => ({ ...item, key: String(index) }))}
        approval={session.permissions.includes("approval.decide")} pending={bill.isPending}
        error={bill.isError ? errorMessage(bill.error, "Could not create the bills.") : undefined} close={() => setBillingOpen(false)}
        save={createBilling} />}
      <ReceiptDialog receipt={receipt} close={() => setReceipt(null)} />
    </div>
  );
}

function ScheduleDialog({ session, outlet, items, total, hold, close, done }: {
  session: Session; outlet: string; items: Sale["items"]; total: number; hold?: string; close: () => void; done: () => void;
}) {
  const mutation = useCounterCommand<{ slug: string }>(session, outlet);
  const [inputError, setInputError] = useState("");
  return <OperationDialog title="Schedule pickup or delivery" description="Choose a future time in this device’s time zone. Staff release the booking from Scheduled orders." open
    pending={mutation.isPending} error={inputError || (mutation.isError ? errorMessage(mutation.error, "Could not confirm the booking. Use the same details to retry.") : undefined)}
    onOpenChange={(open) => { if (!open) close(); }}
    submit={(form) => {
      const scheduledAt = new Date(String(form.get("when")));
      const channel = String(form.get("channel"));
      const address = String(form.get("address") ?? "").trim();
      if (!Number.isFinite(scheduledAt.getTime())) { setInputError("Enter a valid service time."); return; }
      if (channel === "delivery" && !address) { setInputError("Enter a delivery address."); return; }
      setInputError("");
      mutation.mutate({
        endpoint: "/fulfillment/scheduled", body: {
          channel, customerName: form.get("customer"), contact: form.get("contact"), address: channel === "delivery" ? address : undefined,
          scheduledAt: scheduledAt.toISOString(), expectedTotalPaisa: total, items, heldOrderSlug: hold,
        }
      }, { onSuccess: done });
    }}>
    <ChoiceField name="channel" label="Service" options={[{ value: "takeaway", label: "Pickup" }, { value: "delivery", label: "Delivery" }]} />
    <TextField name="when" label="Scheduled time" type="datetime-local" />
    <TextField name="customer" label="Customer name" maxLength={160} />
    <TextField name="contact" label="Customer contact" type="tel" maxLength={80} />
    <TextField name="address" label="Delivery address (delivery only)" required={false} maxLength={500} />
  </OperationDialog>;
}

export function ProductDialog({ product, close, add }: { product: Product; close: () => void; add: (item: CartItem) => void }) {
  const [variantSlug, setVariant] = useState("");
  const [modifierSlugs, setModifiers] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const variant = product.variants.find((option) => option.slug === variantSlug);
  const modifiers = product.modifiers.filter((option) => modifierSlugs.includes(option.slug));
  const unitPaisa = (variant?.pricePaisa ?? product.basePricePaisa) + modifiers.reduce((sum, item) => sum + item.pricePaisa, 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const modifierOptionSlugs = modifiers.map((item) => item.slug).sort();
    add({
      key: JSON.stringify([product.slug, variantSlug, modifierOptionSlugs, notes.trim()]),
      productSlug: product.slug, name: product.name, unitPaisa, quantity,
      variantSlug: variant?.slug, modifierOptionSlugs, notes: notes.trim() || undefined,
      details: [variant?.name ?? "", ...modifiers.map((item) => item.name), notes.trim()].filter(Boolean),
    });
  }

  return <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{product.name}</DialogTitle>
        <DialogDescription>{product.category} · {money(unitPaisa)}</DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        <FieldGroup>
          {product.variants.length > 0 && <Field>
            <FieldLabel htmlFor="counter-variant">Size or variant</FieldLabel>
            <NativeSelect id="counter-variant" className="w-full max-w-full" value={variantSlug} onChange={(event) => setVariant(event.target.value)}>
              <NativeSelectOption value="">Regular · {money(product.basePricePaisa)}</NativeSelectOption>
              {product.variants.map((item) => <NativeSelectOption key={item.slug} value={item.slug}>{item.name} · {money(item.pricePaisa)}</NativeSelectOption>)}
            </NativeSelect>
          </Field>}
          {product.modifiers.length > 0 && <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Add-ons</legend>
            {product.modifiers.map((item) => <label key={item.slug} className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
              <span className="flex items-center gap-2">
                <input type="checkbox" checked={modifierSlugs.includes(item.slug)} onChange={(event) => {
                  const checked = event.target.checked;
                  setModifiers((selected) => checked ? [...selected, item.slug] : selected.filter((slug) => slug !== item.slug));
                }} /> {item.name}
              </span>
              <span>+ {money(item.pricePaisa)}</span>
            </label>)}
          </fieldset>}
          <Field>
            <FieldLabel htmlFor="counter-item-qty">Quantity</FieldLabel>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" aria-label="Decrease modal quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</Button>
              <Input
                id="counter-item-qty"
                type="number"
                min={1}
                max={99}
                className="h-9 w-20 text-center font-mono tabular-nums"
                value={quantity}
                onChange={(event) => setQuantity(Math.max(1, Math.min(99, Number.parseInt(event.target.value, 10) || 1)))}
              />
              <Button type="button" variant="outline" size="sm" aria-label="Increase modal quantity" onClick={() => setQuantity((q) => Math.min(99, q + 1))}>+</Button>
            </div>
          </Field>
          <Field>
            <FieldLabel htmlFor="counter-item-notes">Preparation notes</FieldLabel>
            <Input id="counter-item-notes" value={notes} maxLength={500} onChange={(event) => setNotes(event.target.value)} placeholder="Optional" />
          </Field>
        </FieldGroup>
        <DialogFooter><Button type="submit" disabled={unitPaisa * quantity > 2_147_483_647}>Add {quantity} to order · {money(unitPaisa * quantity)}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
