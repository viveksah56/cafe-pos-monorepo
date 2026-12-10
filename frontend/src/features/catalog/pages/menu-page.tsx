import { useMemo, useState, type FormEvent } from "react";
import { Coffee, LayoutGrid, List, Plus, Search, Soup, Utensils } from "lucide-react";
import { KpiCard } from "@/components/common/kpi-card";
import { StatusBadge } from "@/components/data-display/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { errorMessage } from "@/lib/api";
import type { Session } from "@/features/auth/types/session.types";
import { money, parseCash } from "@/lib/money";
import { useCounterCommand, useCounterQuery } from "@/features/pos/hooks/use-counter";
import { type Product } from "@/features/catalog/types/menu.types";
import { type Station } from "@/features/kitchen/types/prep.types";

export function MenuPage({ session, outlet }: { session: Session; outlet: string }) {
  const menu = useCounterQuery<Product[]>(session, outlet, "/counter/menu?includeUnavailable=true");
  const stations = useCounterQuery<Station[]>(session, outlet, "/prep/stations");
  const availability = useCounterCommand<Product>(session, outlet);
  const create = useCounterCommand<Product>(session, outlet);

  const [formError, setFormError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  const [addOpen, setAddOpen] = useState(false);

  const canCreate = session.permissions.includes("catalog.manage");
  const items = menu.data ?? [];

  const categories = useMemo(
    () => Array.from(new Set(items.map((p) => p.category).filter(Boolean))),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((p) => {
      if (category && p.category !== category) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    });
  }, [items, category, search]);

  const availableCount = items.filter((p) => p.available).length;
  const soldOutCount = items.length - availableCount;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create.isPending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const basePricePaisa = parseCash(String(fields.get("price")));
    const variantName = String(fields.get("variantName") ?? "").trim();
    const modifierName = String(fields.get("modifierName") ?? "").trim();
    const variantPrice = parseCash(String(fields.get("variantPrice")));
    const modifierPrice = parseCash(String(fields.get("modifierPrice")));
    if (
      basePricePaisa === null ||
      Boolean(variantName) !== (variantPrice !== null) ||
      Boolean(modifierName) !== (modifierPrice !== null)
    ) {
      setFormError("Please enter a valid price, and include both a name and price for any size or extra you add.");
      return;
    }
    setFormError("");
    create.mutate(
      {
        endpoint: "/counter/menu",
        body: {
          name: fields.get("name"),
          category: fields.get("category"),
          stationSlug: fields.get("station"),
          basePricePaisa,
          variants: variantName ? [{ name: variantName, pricePaisa: variantPrice }] : [],
          modifiers: modifierName ? [{ name: modifierName, pricePaisa: modifierPrice }] : [],
        },
      },
      {
        onSuccess: () => {
          form.reset();
          setAddOpen(false);
        },
      }
    );
  }

  const currencyPattern = "[0-9]{1,8}([.][0-9]{1,2})?";

  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total items" value={items.length} />
        <KpiCard label="Available" value={availableCount} />
        <KpiCard label="Out of stock" value={soldOutCount} />
        <KpiCard label="Categories" value={categories.length} />
      </div>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 font-display text-base">
              <Utensils className="size-4 text-primary" aria-hidden="true" />
              Menu items
            </CardTitle>
            <CardDescription>Browse items, switch between card and list views, or update availability.</CardDescription>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-60 sm:flex-none">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Search menu items"
                placeholder="Search items…"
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

            {canCreate && (
              <Button
                type="button"
                disabled={stations.isSuccess && stations.data.length === 0}
                onClick={() => {
                  setFormError("");
                  setAddOpen(true);
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                Add item
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="grid gap-4">
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Categories">
              {["", ...categories].map((cat) => (
                <Button
                  key={cat || "all"}
                  type="button"
                  size="sm"
                  variant={category === cat ? "default" : "outline"}
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                >
                  {cat || "All items"}
                </Button>
              ))}
            </div>
          )}

          {menu.isPending && <p role="status" className="text-sm text-muted-foreground">Loading menu…</p>}
          {menu.isError && (
            <div role="alert" className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-destructive">{errorMessage(menu.error, "Could not load the menu.")}</p>
              <Button variant="outline" type="button" onClick={() => void menu.refetch()}>
                Try again
              </Button>
            </div>
          )}
          {availability.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(availability.error, "Could not update item status.")}
            </p>
          )}
          {canCreate && stations.isSuccess && stations.data.length === 0 && (
            <p className="rounded-lg border border-dashed px-3.5 py-2.5 text-sm text-muted-foreground">
              Set up at least one kitchen or bar station before adding new items.
            </p>
          )}

          {menu.isSuccess && filtered.length === 0 && (
            <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
              No menu items match your filter.
            </p>
          )}

          {menu.isSuccess && filtered.length > 0 && viewMode === "card" && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((product) => {
                const Icon = product.category === "Coffee" || product.category === "Cold drinks" ? Coffee : Soup;
                return (
                  <article
                    key={product.slug}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border/70 bg-background/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold">{product.name}</h3>
                          <p className="text-xs text-muted-foreground">{product.category}</p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                        {money(product.basePricePaisa)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge
                          tone={product.available ? "success" : "warning"}
                          label={product.available ? "Available" : "Out of stock"}
                        />
                        {product.variants.length > 0 && (
                          <Badge variant="secondary" className="text-[11px]">
                            {product.variants.length} {product.variants.length === 1 ? "size" : "sizes"}
                          </Badge>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={availability.isPending}
                        aria-label={`${product.available ? "Mark out of stock" : "Restock"} ${product.name}`}
                        onClick={() =>
                          availability.mutate({
                            endpoint: "/counter/menu/" + product.slug,
                            method: "patch",
                            body: { available: !product.available },
                          })
                        }
                      >
                        {product.available ? "Mark sold out" : "Restock"}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {menu.isSuccess && filtered.length > 0 && viewMode === "list" && (
            <div className="divide-y overflow-hidden rounded-xl border border-border/70 bg-background/60">
              {filtered.map((product) => {
                const Icon = product.category === "Coffee" || product.category === "Cold drinks" ? Coffee : Soup;
                return (
                  <article
                    key={product.slug}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold">{product.name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {product.category}
                          {product.variants.length > 0 && ` · ${product.variants.length} ${product.variants.length === 1 ? "size" : "sizes"}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        {money(product.basePricePaisa)}
                      </span>
                      <StatusBadge
                        tone={product.available ? "success" : "warning"}
                        label={product.available ? "Available" : "Out of stock"}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={availability.isPending}
                        aria-label={`${product.available ? "Mark out of stock" : "Restock"} ${product.name}`}
                        onClick={() =>
                          availability.mutate({
                            endpoint: "/counter/menu/" + product.slug,
                            method: "patch",
                            body: { available: !product.available },
                          })
                        }
                      >
                        {product.available ? "Mark sold out" : "Restock"}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {canCreate && Boolean(stations.data?.length) && (
        <Dialog open={addOpen} onOpenChange={(open) => { if (!open) { setAddOpen(false); setFormError(""); } }}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle className="font-display text-lg">Add menu item</DialogTitle>
              <DialogDescription>
                Create a new food or drink item for this outlet’s menu.
              </DialogDescription>
            </DialogHeader>
            <form className="grid gap-4" onSubmit={submit}>
              <FieldGroup className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="menu-name">Item name</FieldLabel>
                  <Input id="menu-name" name="name" placeholder="e.g. Iced Americano" required maxLength={160} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="menu-category">Category</FieldLabel>
                  <Input id="menu-category" name="category" placeholder="e.g. Coffee, Bakery" required maxLength={160} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="menu-price">Price (NPR)</FieldLabel>
                  <Input
                    id="menu-price"
                    name="price"
                    placeholder="e.g. 180.00"
                    required
                    pattern={currencyPattern}
                    inputMode="decimal"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="menu-station">Prepared at</FieldLabel>
                  <NativeSelect id="menu-station" name="station" className="w-full max-w-full" required>
                    {stations.data?.map((station) => (
                      <NativeSelectOption key={station.slug} value={station.slug}>
                        {station.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
              </FieldGroup>

              <details className="rounded-xl border border-border/70 bg-muted/20 p-3.5">
                <summary className="cursor-pointer text-sm font-medium">
                  Sizes &amp; extras (optional)
                </summary>
                <FieldGroup className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="menu-variant">Size or option</FieldLabel>
                    <Input id="menu-variant" name="variantName" placeholder="e.g. Large" maxLength={160} />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="menu-variant-price">Option price (NPR)</FieldLabel>
                    <Input
                      id="menu-variant-price"
                      name="variantPrice"
                      placeholder="e.g. 220.00"
                      pattern={currencyPattern}
                      inputMode="decimal"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="menu-modifier">Extra or topping</FieldLabel>
                    <Input id="menu-modifier" name="modifierName" placeholder="e.g. Oat milk" maxLength={160} />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="menu-modifier-price">Extra price (NPR)</FieldLabel>
                    <Input
                      id="menu-modifier-price"
                      name="modifierPrice"
                      placeholder="e.g. 50.00"
                      pattern={currencyPattern}
                      inputMode="decimal"
                    />
                  </Field>
                </FieldGroup>
              </details>

              {(formError || create.isError) && (
                <p role="alert" className="text-sm text-destructive">
                  {formError || errorMessage(create.error, "Could not add this item.")}
                </p>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={create.isPending}>
                  <Plus className="size-4" aria-hidden="true" />
                  {create.isPending ? "Saving…" : "Save item"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
