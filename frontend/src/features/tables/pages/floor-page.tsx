import { Link } from "react-router-dom";
import { memo,useMemo,useState } from "react";
import { Armchair,ArrowRightLeft,Banknote,CalendarDays,CheckCircle2,Coffee,LayoutGrid,List,Plus,ReceiptText,Search,ShoppingBag,Soup,Trash2,Users } from "lucide-react";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge } from "@/components/data-display/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button,buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip,TooltipContent,TooltipTrigger } from "@/components/ui/tooltip";
import {
Card,
CardContent,
CardDescription,
CardFooter,
CardHeader,
CardTitle,
} from "@/components/ui/card";
import { Tabs,TabsList,TabsTrigger } from "@/components/ui/tabs";
import { type Session } from "@/features/auth/types/session.types";
import { money,parseCash } from "@/lib/money";
import { useCounterCommand,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { type Product } from "@/features/catalog/types/menu.types";
import { type Receipt } from "@/features/billing/types/receipt.types";
import { type Register } from "@/features/cash-register/types/register.types";
import { ProductDialog,type CartItem } from "@/features/pos/pages/counter-page";
import { ReceiptDialog } from "@/features/billing/components/receipt-dialog";
import { errorMessage } from "@/lib/api";
import { GuestRequests,TableMenuCode } from "@/features/guest-ordering/components/guest-floor";
import { ChoiceField,OperationDialog,TextField } from "@/components/dialogs/operation-dialog";

type Round = { slug: string; number: string; status: string; billingStarted: boolean; billPaid?: boolean; billPending?: boolean; totalPaisa: number; items: { name: string; quantity: number; variant: string | null; modifierNames: string[] }[] };
type Table = { slug: string; name: string; seats: number; partySize: number; version: number; rounds: Round[] };
type Reservation = { slug: string; tableSlug: string; guestName: string; partySize: number; startsAt: string; endsAt: string };
type Action = { kind: "add" | "book" } | { kind: "seat" | "release" | "move"; table: Table; booking?: Reservation }
  | { kind: "pay" | "void"; round: Round } | { kind: "cancel"; booking: Reservation };
const labels = {
  add: "Add table", book: "Book reservation", seat: "Seat party", release: "Release table", move: "Move party",
  pay: "Record table cash", void: "Void unpaid round", cancel: "Cancel reservation"
} as const;

export function FloorPage({ session, outlet }: { session: Session; outlet: string }) {
  const can = (grant: string) => session.permissions.includes(grant);
  const floor = useCounterQuery<Table[]>(session, outlet, "/floor/tables", true, 5_000);
  const reservations = useCounterQuery<Reservation[]>(session, outlet, "/floor/reservations", can("reservations.read"));
  const registers = useCounterQuery<Register[]>(session, outlet, "/counter/registers", can("drawer.view"));
  const mutation = useCounterCommand<Receipt | { slug: string }>(session, outlet);
  const [action, setAction] = useState<Action | null>(null);
  const [addingRound, setAddingRound] = useState<Table | null>(null);
  const [filter, setFilter] = useState<"all" | "available" | "occupied">("all");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [validation, setValidation] = useState("");
  const tables = floor.data ?? [];
  const occupiedCount = useMemo(
    () => tables.filter((table) => table.partySize > 0).length,
    [tables],
  );
  const availableCount = tables.length - occupiedCount;
  const seated = tables.reduce((sum, table) => sum + table.partySize, 0);
  const visibleTables = useMemo(
    () =>
      tables.filter((table) =>
        filter === "available"
          ? table.partySize === 0
          : filter === "occupied"
            ? table.partySize > 0
            : true,
      ),
    [filter, tables],
  );
  const drawers = useMemo(
    () => (registers.data ?? []).filter((register) => register.drawer?.status === "open"),
    [registers.data],
  );

  function start(next: Action) {
    mutation.reset();
    setValidation("");
    setAction(next);
  }

  function submit(data: FormData) {
    if (!action) return;
    const field = (name: string) => String(data.get(name) ?? "");
    let endpoint: string;
    let body: unknown;
    switch (action.kind) {
      case "add":
        endpoint = "/floor/tables";
        body = { name: field("name"), seats: Number(field("seats")) };
        break;
      case "book":
        endpoint = "/floor/reservations";
        body = {
          guestName: field("guest"), tableSlug: field("table"), partySize: Number(field("party")),
          startsAt: new Date(field("start")).toISOString(), endsAt: new Date(field("end")).toISOString()
        };
        break;
      case "seat":
        endpoint = "/floor/tables/" + action.table.slug + "/seat";
        body = { expectedVersion: action.table.version, partySize: Number(field("party")), reservationSlug: action.booking?.slug };
        break;
      case "release":
        endpoint = "/floor/tables/" + action.table.slug + "/release";
        body = { expectedVersion: action.table.version };
        break;
      case "move": {
        const destination = tables.find((table) => table.slug === field("destination"));
        if (!destination) return;
        endpoint = "/floor/tables/" + action.table.slug + "/move";
        body = { expectedVersion: action.table.version, destinationSlug: destination.slug, destinationVersion: destination.version };
        break;
      }
      case "pay": {
        const received = parseCash(field("cash"));
        if (received === null || received < action.round.totalPaisa) {
          setValidation("Enter the cash received. It must cover the round total.");
          return;
        }
        endpoint = "/floor/orders/" + action.round.slug + "/pay";
        body = { drawerSlug: field("drawer"), tenderedPaisa: received };
        break;
      }
      case "void":
        endpoint = "/floor/orders/" + action.round.slug + "/void";
        body = { reason: field("reason") };
        break;
      case "cancel":
        endpoint = "/floor/reservations/" + action.booking.slug + "/cancel";
        body = {};
        break;
    }
    setValidation("");
    const currentAction = action;
    mutation.mutate({ endpoint, body }, {
      onSuccess: (response) => {
        if ("items" in response) setReceipt(response);
        setAction(null);
        if (currentAction.kind === "pay" && can("floor.close")) {
          const tableForRound = tables.find((table) => table.rounds.some((round) => round.slug === currentAction.round.slug));
          if (tableForRound && tableForRound.rounds.length === 1) {
            mutation.mutate({
              endpoint: "/floor/tables/" + tableForRound.slug + "/release",
              body: { expectedVersion: tableForRound.version },
            });
          }
        }
      }
    });
  }

  return <div className="@container grid gap-5">
    <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center @3xl:justify-between">
      <Tabs
        value={filter}
        onValueChange={(value) => {
          if (value === "all" || value === "available" || value === "occupied") {
            setFilter(value);
          }
        }}
      >
        <TabsList className="w-full overflow-x-auto sm:w-fit" aria-label="Filter tables">
          <TabsTrigger value="all">All ({tables.length})</TabsTrigger>
          <TabsTrigger value="available">Available ({availableCount})</TabsTrigger>
          <TabsTrigger value="occupied">Occupied ({occupiedCount})</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="flex flex-wrap gap-2">
        {can("reservations.manage") && !!tables.length && <Button type="button" variant="outline" onClick={() => start({ kind: "book" })}><CalendarDays className="size-4" aria-hidden="true" /> Book reservation</Button>}
        {can("floor.manage") && <Button type="button" onClick={() => start({ kind: "add" })}><Plus className="size-4" aria-hidden="true" /> Add table</Button>}
      </div>
    </div>
    {floor.isSuccess && <div className="grid grid-cols-2 gap-2.5 @2xl:grid-cols-4">
      <KpiCard label="Occupied tables" value={occupiedCount} />
      <KpiCard label="Available tables" value={availableCount} />
      <KpiCard label="Guests seated" value={seated} />
      <KpiCard label="Active rounds" value={tables.reduce((sum, table) => sum + table.rounds.length, 0)} />
    </div>}
    {floor.isError && <p role="alert">{errorMessage(floor.error, "Could not load the floor.")}</p>}
    {floor.isPending && <p role="status">Loading tables…</p>}
    {floor.isSuccess && !tables.length && (
      <Card><CardContent className="p-6 text-sm text-muted-foreground">No tables are configured for this outlet.</CardContent></Card>
    )}
    {floor.isSuccess && !!tables.length && !visibleTables.length && (
      <Card><CardContent className="p-6 text-sm text-muted-foreground">No {filter} tables right now.</CardContent></Card>
    )}
    <div className="grid min-w-0 items-stretch gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
      {visibleTables.map((table) => (
        <FloorTableCard
          key={table.slug}
          table={table}
          outlet={outlet}
          session={session}
          can={can}
          onTakeOrder={setAddingRound}
          onStartAction={start}
        />
      ))}
    </div>
    <div className="grid gap-4 @3xl:grid-cols-2">
      {can("order.accept") && can("reservations.read") && (
        <Card>
          <CardContent className="pt-5">
            <GuestRequests session={session} outlet={outlet} />
          </CardContent>
        </Card>
      )}
      {can("reservations.read") && (
        <Card aria-label="Reservations">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-base">
              <CalendarDays className="size-4 text-primary" aria-hidden="true" />
              Upcoming reservations
            </CardTitle>
            <CardDescription>Scheduled bookings ready to be seated on arrival.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {reservations.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(reservations.error, "Could not load reservations.")}</p>}
            {reservations.isSuccess && reservations.data.length === 0 && (
              <p className="rounded-lg border border-dashed px-3.5 py-6 text-center text-sm text-muted-foreground">
                No upcoming reservations.
              </p>
            )}
            {reservations.data?.map((booking) => {
              const table = tables.find((row) => row.slug === booking.tableSlug);
              return (
                <div key={booking.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/60 p-3">
                  <div>
                    <p className="text-sm font-medium">{booking.guestName} · {booking.partySize} guests</p>
                    <p className="text-xs text-muted-foreground">
                      {table?.name} · {new Date(booking.startsAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {table?.partySize === 0 && can("floor.seat") && (
                      <Button type="button" size="sm" variant="outline" onClick={() => start({ kind: "seat", table, booking })}>
                        Seat booking
                      </Button>
                    )}
                    {can("reservations.manage") && (
                      <Button type="button" size="sm" variant="ghost" onClick={() => start({ kind: "cancel", booking })}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
    {addingRound && <RoundDialog key={addingRound.slug} table={addingRound} session={session} outlet={outlet} close={() => setAddingRound(null)} />}
    {action && <OperationDialog title={labels[action.kind]} description={
      action.kind === "pay" ? `Round ${action.round.number} totals ${money(action.round.totalPaisa)}.` :
        action.kind === "book" ? "Reservation times use this device’s local time." :
          action.kind === "void" ? "Queuing is cancelled and unused ingredients are returned to stock." :
            "Confirm the details for this outlet."
    } open pending={mutation.isPending} disabled={action.kind === "pay" && !drawers.length}
      error={validation || (mutation.isError ? errorMessage(mutation.error, "The action could not be saved.") : undefined)}
      onOpenChange={(open) => { if (!open) setAction(null); }} submit={submit}>
      {action.kind === "add" && <><TextField name="name" label="Table name" maxLength={160} /><TextField type="number" name="seats" label="Seats" min={1} max={50} /></>}
      {action.kind === "seat" && <TextField type="number" name="party" label="Guest count" min={1} max={action.table.seats} defaultValue={action.booking?.partySize} />}
      {action.kind === "move" && <ChoiceField name="destination" label="Destination table" options={tables.filter((table) => !table.partySize && table.seats >= action.table.partySize)
        .map((table) => ({ value: table.slug, label: table.name }))} />}
      {action.kind === "book" && <>
        <ChoiceField name="table" label="Table" options={tables.map((table) => ({ value: table.slug, label: table.name + " · " + table.seats + " seats" }))} />
        <TextField name="guest" label="Guest name" maxLength={160} />
        <TextField type="number" name="party" label="Guest count" min={1} max={50} />
        <TextField type="datetime-local" name="start" label="Starts at" />
        <TextField type="datetime-local" name="end" label="Ends at" />
      </>}
      {action.kind === "pay" && (drawers.length ? <>
        <ChoiceField name="drawer" label="Drawer" options={drawers.map((register) => ({ value: register.drawer!.slug, label: register.name }))} />
        <TextField name="cash" label="Cash received (NPR)" defaultValue={(action.round.totalPaisa / 100).toFixed(2)} />
      </> : <p>Open a drawer at the cash counter to take payment.</p>)}
      {action.kind === "void" && <TextField name="reason" label="Reason" maxLength={500} />}
    </OperationDialog>}
    <ReceiptDialog receipt={receipt} close={() => setReceipt(null)} />
  </div>;
}

function RoundDialog({ table, session, outlet, close }: { table: Table; session: Session; outlet: string; close: () => void }) {
  const menu = useCounterQuery<Product[]>(session, outlet, "/counter/menu");
  const mutation = useCounterCommand<{ slug: string }>(session, outlet);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [product, setProduct] = useState<Product>();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  const needsSeating = table.partySize === 0;
  const [partySize, setPartySize] = useState(() => Math.min(2, Math.max(1, table.seats)));
  const total = cart.reduce((sum, item) => sum + item.unitPaisa * item.quantity, 0);
  const quickCounts = [1, 2, 3, 4].filter((count) => count <= table.seats);
  const categories = useMemo(
    () => Array.from(new Set((menu.data ?? []).map((p) => p.category).filter(Boolean))),
    [menu.data]
  );
  const matchingMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (menu.data ?? []).filter((item) => {
      if (category && item.category !== category) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [menu.data, category, search]);

  async function submitOrder() {
    let targetVersion = table.version;
    if (needsSeating) {
      await mutation.mutateAsync({
        endpoint: `/floor/tables/${table.slug}/seat`,
        body: { expectedVersion: table.version, partySize },
      });
      targetVersion = table.version + 1;
    }
    await mutation.mutateAsync({
      endpoint: `/floor/tables/${table.slug}/orders`,
      body: {
        expectedTableVersion: targetVersion,
        expectedTotalPaisa: total,
        items: cart.map(({ productSlug, variantSlug, modifierOptionSlugs, quantity, notes }) => ({
          productSlug,
          variantSlug,
          modifierOptionSlugs,
          quantity,
          notes,
        })),
      },
    });
    close();
  }

  return <>
    <OperationDialog
      wide
      title={needsSeating ? `Take order · ${table.name}` : `Add round · ${table.name}`}
      description={
        needsSeating
          ? "Seats the table automatically and sends this order to preparation."
          : "Send these items to the preparation board. The cashier can settle this round separately."
      }
      confirm="Send to preparation"
      open
      pending={mutation.isPending}
      disabled={!cart.length || total > 2_147_483_647 || (needsSeating && (partySize < 1 || partySize > table.seats))}
      onOpenChange={(open) => { if (!open) close(); }}
      error={mutation.isError ? errorMessage(mutation.error, "Could not send the round.") : undefined}
      submit={() => { void submitOrder(); }}
    >
      {needsSeating && (
        <div className="grid gap-2 rounded-lg border border-border bg-secondary/40 p-3">
          <span className="text-xs font-medium text-muted-foreground">
            Guests at table (max {table.seats})
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {quickCounts.map((count) => (
              <Button
                key={count}
                type="button"
                size="sm"
                variant={partySize === count ? "default" : "outline"}
                onClick={() => setPartySize(count)}
              >
                {count}
              </Button>
            ))}
            <input
              type="number"
              aria-label="Custom guest count"
              min={1}
              max={table.seats}
              value={partySize}
              onChange={(e) => setPartySize(Math.max(1, Math.min(table.seats, Number(e.target.value) || 1)))}
              className="h-8 w-16 rounded-md border bg-background px-2 text-center font-mono text-xs"
            />
          </div>
        </div>
      )}
      {menu.isError && <p role="alert" className="text-sm text-destructive">Could not load the menu.</p>}

      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              aria-label="Search menu items"
              placeholder="Search menu items…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="inline-flex items-center rounded-lg border border-input bg-card p-0.5" role="group" aria-label="Menu layout">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant={viewMode === "card" ? "default" : "ghost"}
                    aria-label="Card view"
                    aria-pressed={viewMode === "card"}
                    onClick={() => setViewMode("card")}
                  >
                    <LayoutGrid className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>Card view</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant={viewMode === "list" ? "default" : "ghost"}
                    aria-label="List view"
                    aria-pressed={viewMode === "list"}
                    onClick={() => setViewMode("list")}
                  >
                    <List className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>List view</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Categories">
            {["", ...categories].map((cat) => (
              <Button
                key={cat || "all"}
                type="button"
                size="sm"
                variant={category === cat ? "default" : "outline"}
                onClick={() => setCategory(cat)}
              >
                {cat || "All"}
              </Button>
            ))}
          </div>
        )}

        {viewMode === "card" ? (
          <div className="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
            {matchingMenu.map((item) => {
              const Icon = item.category === "Coffee" || item.category === "Cold drinks" ? Coffee : Soup;
              return (
                <button
                  key={item.slug}
                  type="button"
                  disabled={cart.length >= 40}
                  onClick={() => setProduct(item)}
                  className="flex min-h-20 flex-col justify-between gap-2 rounded-xl border border-border/70 bg-card p-3 text-left transition-colors hover:bg-accent disabled:opacity-50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <Plus className="size-4 text-primary" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{money(item.basePricePaisa)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="max-h-60 divide-y overflow-y-auto rounded-xl border border-border/70 bg-card">
            {matchingMenu.map((item) => {
              const Icon = item.category === "Coffee" || item.category === "Cold drinks" ? Coffee : Soup;
              return (
                <button
                  key={item.slug}
                  type="button"
                  disabled={cart.length >= 40}
                  onClick={() => setProduct(item)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-accent disabled:opacity-50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.category}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="font-mono text-xs font-medium">{money(item.basePricePaisa)}</span>
                    <Plus className="size-4 text-primary" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-2.5 rounded-xl border border-border/70 bg-muted/20 p-3.5">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ShoppingBag className="size-3.5 text-primary" aria-hidden="true" />
            Round items ({cart.reduce((sum, item) => sum + item.quantity, 0)})
          </span>
          <span className="font-mono text-sm font-bold normal-case text-foreground">
            Total {money(total)}
          </span>
        </div>

        {cart.length === 0 ? (
          <p className="py-2 text-center text-xs text-muted-foreground">
            Select any item above to add it to this round.
          </p>
        ) : (
          <ul className="grid max-h-40 gap-1.5 overflow-y-auto">
            {cart.map((item, index) => (
              <li
                key={index}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {item.quantity} × {item.name}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {money(item.unitPaisa * item.quantity)}
                    {item.details.length ? ` · ${item.details.join(", ")}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    type="button"
                    size="icon-xs"
                    aria-label={`Decrease ${item.name} quantity`}
                    onClick={() =>
                      setCart((items) =>
                        item.quantity <= 1
                          ? items.filter((_, i) => i !== index)
                          : items.map((entry, i) => (i === index ? { ...entry, quantity: entry.quantity - 1 } : entry))
                      )
                    }
                  >
                    −
                  </Button>
                  <Button
                    variant="outline"
                    type="button"
                    size="icon-xs"
                    aria-label={`Increase ${item.name} quantity`}
                    onClick={() =>
                      setCart((items) =>
                        items.map((entry, i) =>
                          i === index ? { ...entry, quantity: Math.min(99, entry.quantity + 1) } : entry
                        )
                      )
                    }
                  >
                    +
                  </Button>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          variant="ghost"
                          type="button"
                          size="icon-xs"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => setCart((items) => items.filter((_, itemIndex) => index !== itemIndex))}
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        </Button>
                      }
                    />
                    <TooltipContent>Remove item</TooltipContent>
                  </Tooltip>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </OperationDialog>
    {product && <ProductDialog key={product.slug} product={product} close={() => setProduct(undefined)}
      add={(item) => { setCart((items) => [...items, item]); setProduct(undefined); }} />}
  </>;
}

const FloorTableCard = memo(function FloorTableCard({
  table,
  outlet,
  session,
  can,
  onTakeOrder,
  onStartAction,
}: {
  table: Table;
  outlet: string;
  session: Session;
  can: (grant: string) => boolean;
  onTakeOrder: (table: Table) => void;
  onStartAction: (action: Action) => void;
}) {
  const occupied = table.partySize > 0;
  const tableTotalPaisa = table.rounds.reduce((sum, round) => sum + round.totalPaisa, 0);
  const primaryBillRound = table.rounds.find((round) => !round.billingStarted) ?? table.rounds[0];

  return (
    <Card
      className="table-position flex h-full flex-col justify-between"
      data-occupied={occupied}
    >
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 border-b border-border/50 pb-3">
        <div className="grid min-w-0 gap-1">
          <CardTitle className="flex items-center gap-2 whitespace-nowrap font-display text-base font-semibold">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
              <Armchair className="size-4" aria-hidden="true" />
            </span>
            <span className="truncate">{table.name}</span>
          </CardTitle>
          <CardDescription className="flex items-center gap-1.5 whitespace-nowrap text-xs">
            <Users className="size-3.5 shrink-0" aria-hidden="true" />
            {occupied ? `${table.partySize} / ${table.seats} guests` : `${table.seats} seats`}
          </CardDescription>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <StatusBadge
            tone={occupied ? "warning" : "success"}
            label={occupied ? "Occupied" : "Available"}
          />
          {table.rounds.length > 0 && (
            <span className="whitespace-nowrap font-mono text-xs font-semibold tabular-nums text-foreground">
              {table.rounds.length} {table.rounds.length === 1 ? "round" : "rounds"} ·{" "}
              {money(tableTotalPaisa)}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 py-3">
        {table.rounds.length > 0 ? (
          <div className="grid max-h-56 gap-2 overflow-y-auto pr-1">
            {table.rounds.map((round) => (
              <section
                key={round.slug}
                className="grid gap-2 rounded-xl border border-border/60 bg-background/60 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span>Round {round.number}</span>
                    <Badge
                      variant={round.billPaid ? "default" : "secondary"}
                      className={`text-[10px] capitalize ${round.billPaid ? "bg-status-success-bg text-status-success-fg hover:bg-status-success-bg" : round.billPending ? "bg-status-warning-bg text-status-warning-fg" : ""}`}
                    >
                      {round.billPaid ? "Paid" : round.billPending ? "Pending" : round.status}
                    </Badge>
                  </span>
                  <span className="whitespace-nowrap font-mono font-semibold tabular-nums">{money(round.totalPaisa)}</span>
                </div>
                <ul className="grid gap-0.5 text-muted-foreground">
                  {round.items.map((item, index) => (
                    <li key={index} className="truncate">
                      {item.quantity} × {item.name}
                      {item.variant ? " · " + item.variant : ""}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {!round.billingStarted && !round.billPaid && can("payment.capture_cash") && can("invoice.issue") && (
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      onClick={() => onStartAction({ kind: "pay", round })}
                    >
                      Take cash
                    </Button>
                  )}
                  {can("bill.view") && (round.billingStarted || can("bill.create")) && (
                    <Link
                      to={`/outlets/${outlet}/billing?orderSlug=${round.slug}&tableSlug=${table.slug}&tableVersion=${table.version}`}
                      className={buttonVariants({ variant: "outline", size: "xs" })}
                    >
                      {round.billPaid ? "Issue receipt" : round.billPending ? "Review payment" : "Billing"}
                    </Link>
                  )}
                  {can("order.void") && !round.billingStarted && !round.billPaid && round.status === "accepted" && (
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => onStartAction({ kind: "void", round })}
                    >
                      Void
                    </Button>
                  )}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="flex h-full min-h-20 items-center justify-center rounded-xl border border-dashed border-border/60 bg-muted/15 px-3 py-4 text-center text-xs text-muted-foreground">
            {occupied ? "Seated and ready for the first round." : "Open table ready for walk-ins or reservations."}
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 bg-transparent pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {!occupied && can("floor.seat") && can("order.create") && can("order.send") && (
            <Button type="button" size="sm" onClick={() => onTakeOrder(table)}>
              Take order
            </Button>
          )}
          {!occupied && can("floor.seat") && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onStartAction({ kind: "seat", table })}
            >
              Seat party
            </Button>
          )}
          {occupied && can("order.create") && can("order.send") && (
            <Button
              type="button"
              size="sm"
              variant={table.rounds.length > 0 && primaryBillRound && !primaryBillRound.billPaid ? "outline" : "default"}
              onClick={() => onTakeOrder(table)}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Add round
            </Button>
          )}
          {occupied &&
            primaryBillRound &&
            !primaryBillRound.billPaid &&
            !primaryBillRound.billingStarted &&
            can("payment.capture_cash") &&
            can("invoice.issue") && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      size="sm"
                      aria-label={`Complete cash billing for ${table.name}`}
                      onClick={() => onStartAction({ kind: "pay", round: primaryBillRound })}
                    >
                      <Banknote className="size-3.5" aria-hidden="true" />
                      Take cash
                    </Button>
                  }
                />
                <TooltipContent>Complete cash payment ({money(primaryBillRound.totalPaisa)})</TooltipContent>
              </Tooltip>
            )}
          {occupied &&
            primaryBillRound &&
            !primaryBillRound.billPaid &&
            primaryBillRound.billingStarted &&
            can("bill.view") && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Link
                      to={`/outlets/${outlet}/billing?orderSlug=${primaryBillRound.slug}&tableSlug=${table.slug}&tableVersion=${table.version}`}
                      aria-label={`${primaryBillRound.billPending ? "Review payment" : "Complete bill"} for ${table.name}`}
                      className={buttonVariants({ variant: primaryBillRound.billPending ? "outline" : "default", size: "sm" })}
                    >
                      {primaryBillRound.billPending ? (
                        <>
                          <ReceiptText className="size-3.5" aria-hidden="true" />
                          Pending
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          Complete bill
                        </>
                      )}
                    </Link>
                  }
                />
                <TooltipContent>
                  {primaryBillRound.billPending
                    ? `Pending payment (${money(tableTotalPaisa)})`
                    : `Complete bill (${money(tableTotalPaisa)})`}
                </TooltipContent>
              </Tooltip>
            )}
          {occupied &&
            primaryBillRound &&
            !primaryBillRound.billingStarted &&
            can("bill.view") &&
            can("bill.create") && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Link
                      to={`/outlets/${outlet}/billing?orderSlug=${primaryBillRound.slug}&tableSlug=${table.slug}&tableVersion=${table.version}`}
                      aria-label={`Open billing for ${table.name}`}
                      className={buttonVariants({ variant: "outline", size: "icon-sm" })}
                    >
                      <ReceiptText className="size-3.5" aria-hidden="true" />
                    </Link>
                  }
                />
                <TooltipContent>Open billing ({money(tableTotalPaisa)})</TooltipContent>
              </Tooltip>
            )}
        </div>
        <div className="flex items-center gap-1.5">
          {occupied && can("floor.qr.manage") && (
            <TableMenuCode session={session} outlet={outlet} table={table} />
          )}
          {occupied && can("floor.move") && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Move ${table.name}`}
                    onClick={() => onStartAction({ kind: "move", table })}
                  >
                    <ArrowRightLeft className="size-3.5" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent>Move table</TooltipContent>
            </Tooltip>
          )}
          {occupied && can("floor.close") && !table.rounds.length && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={`Mark ${table.name} available`}
                    onClick={() => onStartAction({ kind: "release", table })}
                  >
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    Mark available
                  </Button>
                }
              />
              <TooltipContent>Release table and mark available</TooltipContent>
            </Tooltip>
          )}
        </div>
      </CardFooter>
    </Card>
  );
});
