import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Session } from "@/features/auth/types/session.types";
import { useCounterCommand,useCounterQuery } from "@/features/pos/hooks/use-counter";
import { errorMessage } from "@/lib/api";
import { ChoiceField,OperationDialog,TextField } from "@/components/dialogs/operation-dialog";
import { RecordsTable,type RecordsColumn } from "@/components/data-table/records-table";

type Stock = { slug: string; name: string; unit: string; quantity: number; threshold: number; low: boolean; version: number };
type StockMovement = { slug: string; change: number; reason: string; createdAt: string; ticketSlug: string | null };
type Recipe = { slug: string; name: string; ingredients: { stockSlug: string; quantity: number }[] };
type Action = { kind: "new" } | { kind: "count" | "receive" | "waste"; stock: Stock };

export function InventoryPage({ session, outlet }: { session: Session; outlet: string }) {
  const can = (permission: string) => session.permissions.includes(permission);
  const stockQuery = useCounterQuery<Stock[]>(session, outlet, "/inventory/items");
  const recipes = useCounterQuery<Recipe[]>(session, outlet, "/inventory/recipes", can("stock.recipe.manage"));
  const mutation = useCounterCommand<{ slug: string }>(session, outlet);
  const [action, setAction] = useState<Action | null>(null);
  const [history, setHistory] = useState("");
  const [recipe, setRecipe] = useState<Recipe>();
  const stock = stockQuery.data ?? [];
  const selected = stock.find((item) => item.slug === history);
  const movements = useCounterQuery<StockMovement[]>(session, outlet, "/inventory/items/" + history + "/movements", Boolean(history));

  function start(next: Action) {
    mutation.reset();
    setAction(next);
  }

  const columns: RecordsColumn<Stock>[] = [
    { accessorKey: "name", header: "Ingredient" },
    { accessorKey: "quantity", header: "On hand", cell: ({ row }) => <span className="tabular-nums">{row.original.quantity} {row.original.unit}</span> },
    { accessorKey: "threshold", header: "Reorder at" },
    { accessorKey: "low", header: "Stock status", cell: ({ row }) => <Badge variant={row.original.low ? "destructive" : "secondary"}>{row.original.low ? "Low stock" : "Available"}</Badge> },
    {
      id: "actions", header: "Actions", cell: ({ row }) => {
        const item = row.original;
        return <div className="flex flex-wrap gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => setHistory(item.slug)}>History</Button>
          {can("stock.count") && <Button type="button" variant="outline" size="sm" onClick={() => start({ kind: "count", stock: item })}>Count</Button>}
          {can("purchase.receive") && <Button type="button" variant="outline" size="sm" onClick={() => start({ kind: "receive", stock: item })}>Receive</Button>}
          {can("stock.waste") && <Button type="button" variant="outline" size="sm" onClick={() => start({ kind: "waste", stock: item })}>Waste</Button>}
        </div>;
      }
    },
  ];

  const labels = { new: "Add ingredient", count: "Record stock count", receive: "Receive stock", waste: "Record waste" };
  return <div className="grid gap-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-muted-foreground">{stock.filter((item) => item.low).length} low · {stock.length} ingredients</p>
      {can("stock.manage") && <Button type="button" onClick={() => start({ kind: "new" })}>Add ingredient</Button>}
    </div>
    {stockQuery.isError && <p role="alert">{errorMessage(stockQuery.error, "Could not load inventory.")}</p>}
    {stockQuery.isPending && <p role="status">Loading inventory…</p>}
    {stockQuery.isSuccess && <RecordsTable title="Ingredients" rows={stock} columns={columns} rowKey={(row) => row.slug} empty="No ingredients at this outlet." />}
    {can("stock.recipe.manage") && <section className="grid gap-3 rounded-xl border bg-card p-4">
      <h2 className="text-lg font-semibold">Recipes</h2>
      {recipes.isError && <p role="alert">Could not load recipes.</p>}
      <div className="flex flex-wrap gap-2">{recipes.data?.map((item) => <Button type="button" variant="outline" key={item.slug} onClick={() => setRecipe(item)}>{item.name}</Button>)}</div>
    </section>}
    {action && <OperationDialog title={labels[action.kind]} description={action.kind === "new" ? "New ingredients start with zero on hand." : `${action.stock.name} · ${action.stock.quantity} ${action.stock.unit} on hand`}
      open onOpenChange={(open) => { if (!open) setAction(null); }} pending={mutation.isPending}
      error={mutation.isError ? errorMessage(mutation.error, "Could not save the stock change.") : undefined}
      submit={(form) => {
        const operation = action.kind === "new" ? {
          endpoint: "/inventory/items", body: { name: form.get("name"), unit: form.get("unit"), threshold: Number(form.get("threshold")) },
        } : {
          endpoint: "/inventory/items/" + action.stock.slug + "/movements",
          body: { expectedVersion: action.stock.version, action: action.kind, quantity: Number(form.get("quantity")), reason: form.get("reason") },
        };
        mutation.mutate(operation, { onSuccess: () => setAction(null) });
      }}>
      {action.kind === "new" ? <>
        <TextField name="name" label="Ingredient name" maxLength={160} /><TextField name="unit" label="Unit (g, ml, or each)" maxLength={24} />
        <TextField name="threshold" type="number" label="Reorder threshold" min={0} max={2_147_483_647} />
      </> : <>
        <TextField name="quantity" type="number" label={action.kind === "count" ? `Counted quantity (${action.stock.unit})` : `Quantity (${action.stock.unit})`}
          min={action.kind === "count" ? 0 : 1} max={2_147_483_647} defaultValue={action.kind === "count" ? action.stock.quantity : undefined} />
        <TextField name="reason" label="Reason" maxLength={500} />
      </>}
    </OperationDialog>}
    {selected && <section className="grid gap-3">
      <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">{selected.name} history</h2><Button type="button" variant="ghost" onClick={() => setHistory("")}>Close history</Button></div>
      {movements.isError && <p role="alert">Could not load movements.</p>}
      {movements.isPending && <p role="status">Loading history…</p>}
      {movements.data && <RecordsTable title="Ingredient movements" rows={movements.data} rowKey={(row) => row.slug} empty="This ingredient has no movements."
        columns={[
          { accessorKey: "createdAt", header: "Time", cell: ({ row }) => new Date(row.original.createdAt).toLocaleString() },
          { accessorKey: "change", header: "Change" }, { accessorKey: "reason", header: "Reason" },
        ]} />}
    </section>}
    {recipe && <RecipeDialog key={recipe.slug} recipe={recipe} stock={stock} session={session} outlet={outlet} close={() => setRecipe(undefined)} />}
  </div>;
}

function RecipeDialog({ stock, recipe, session, outlet, close }: { stock: Stock[]; recipe: Recipe; session: Session; outlet: string; close: () => void }) {
  const [ingredients, setIngredients] = useState(recipe.ingredients);
  const mutation = useCounterCommand<{ slug: string }>(session, outlet);
  const options = stock.filter((item) => !ingredients.some((ingredient) => ingredient.stockSlug === item.slug));
  return <OperationDialog title={recipe.name + " recipe"} description="One serving deducts the quantities listed here." open confirm="Save recipe"
    onOpenChange={(open) => { if (!open) close(); }} pending={mutation.isPending}
    error={mutation.isError ? errorMessage(mutation.error, "Could not save the recipe.") : undefined}
    submit={(form) => {
      const next = String(form.get("ingredient") ?? "");
      const amount = Number(form.get("amount") ?? 0);
      const updated = next && next !== "none" && amount > 0 ? [...ingredients, { stockSlug: next, quantity: amount }] : ingredients;
      mutation.mutate({ endpoint: "/inventory/recipes/" + recipe.slug, method: "put", body: { ingredients: updated } }, { onSuccess: close });
    }}>
    <ul className="grid gap-1">{ingredients.map(({ stockSlug, quantity }) => {
      const item = stock.find((entry) => entry.slug === stockSlug);
      return <li key={stockSlug} className="flex items-center justify-between gap-2"><span>{item?.name ?? stockSlug} · {quantity} {item?.unit}</span>
        <Button type="button" variant="ghost" onClick={() => setIngredients((rows) => rows.filter((row) => row.stockSlug !== stockSlug))}>Remove</Button></li>;
    })}</ul>
    {!!options.length && ingredients.length < 30 && <>
      <ChoiceField name="ingredient" label="Add an ingredient" options={[{ value: "none", label: "Choose an ingredient to add" }, ...options.map((item) => ({ value: item.slug, label: item.name + " (" + item.unit + ")" }))]} />
      <TextField name="amount" label="Quantity per serving" type="number" min={1} max={2_147_483_647} required={false} />
    </>}
  </OperationDialog>;
}
