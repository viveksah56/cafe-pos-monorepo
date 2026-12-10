import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  CreditCard,
  LayoutGrid,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  Store,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export type RoleSummary = {
  slug: string;
  name: string;
  permissions: string[];
  assignable: boolean;
  editable: boolean;
};

type DomainMeta = {
  label: string;
  icon: LucideIcon;
};

const DOMAIN_META: Record<string, DomainMeta> = {
  outlet: { label: "Outlets & Workspace", icon: Store },
  catalog: { label: "Catalog & Menu", icon: ClipboardList },
  order: { label: "Orders & Service", icon: ClipboardList },
  bill: { label: "Bills & Quotes", icon: Receipt },
  invoice: { label: "Invoices & Receipts", icon: Receipt },
  payment: { label: "Payments", icon: CreditCard },
  drawer: { label: "Cash Drawer", icon: Wallet },
  register: { label: "Registers", icon: Wallet },
  floor: { label: "Floor & Tables", icon: LayoutGrid },
  approval: { label: "Approvals", icon: ShieldCheck },
  printer: { label: "Printing", icon: Printer },
  staff: { label: "Staff & Team", icon: Users },
  roles: { label: "Roles & Access", icon: ShieldCheck },
};

function formatActionLabel(permission: string): string {
  const [, action = permission] = permission.split(".");
  return action
    .split("_")
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function getDomainMeta(prefix: string): DomainMeta {
  return (
    DOMAIN_META[prefix] ?? {
      label: prefix ? prefix.charAt(0).toUpperCase() + prefix.slice(1) : "General",
      icon: ShieldCheck,
    }
  );
}

export function RolePermissionsDialog({
  role,
  canManage,
  onClose,
  onEditRole,
}: {
  role: RoleSummary | undefined;
  canManage: boolean;
  onClose: () => void;
  onEditRole: (role: RoleSummary) => void;
}) {
  const [query, setQuery] = useState("");

  const grouped = useMemo(() => {
    if (!role) return [];
    const normalized = query.trim().toLowerCase();
    const buckets = new Map<string, string[]>();
    for (const permission of role.permissions) {
      if (normalized) {
        const label = formatActionLabel(permission).toLowerCase();
        if (!permission.toLowerCase().includes(normalized) && !label.includes(normalized)) {
          continue;
        }
      }
      const prefix = permission.split(".")[0] ?? "general";
      const list = buckets.get(prefix) ?? [];
      list.push(permission);
      buckets.set(prefix, list);
    }
    return Array.from(buckets.entries()).map(([prefix, permissions]) => ({
      prefix,
      meta: getDomainMeta(prefix),
      permissions,
    }));
  }, [role, query]);

  return (
    <Dialog
      open={Boolean(role)}
      onOpenChange={(open) => {
        if (!open) {
          setQuery("");
          onClose();
        }
      }}
    >
      {role && (
        <DialogContent className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
          <DialogHeader className="border-b border-border/70 bg-muted/20 px-6 py-5 text-left">
            <div className="flex flex-wrap items-center gap-2 pr-8">
              <DialogTitle className="font-display text-lg font-semibold tracking-tight">
                {role.name} permissions
              </DialogTitle>
              <Badge variant={role.editable ? "default" : "secondary"}>
                {role.editable ? "Custom role" : "System preset"}
              </Badge>
              <Badge variant="outline">
                {role.assignable ? "Assignable" : "Restricted"}
              </Badge>
            </div>
            <DialogDescription className="mt-1 text-sm text-muted-foreground">
              {role.permissions.length} granted {role.permissions.length === 1 ? "capability" : "capabilities"} across{" "}
              {new Set(role.permissions.map((p) => p.split(".")[0])).size} operational domains.
            </DialogDescription>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="relative min-w-52 flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter capabilities (e.g. drawer, payment, order)…"
                  aria-label="Filter capabilities"
                  className="bg-background pl-9"
                />
              </div>
              {canManage && role.assignable && (
                <Button
                  type="button"
                  onClick={() => {
                    onEditRole(role);
                    setQuery("");
                    onClose();
                  }}
                >
                  {role.editable ? "Edit permissions" : "Create role from preset"}
                </Button>
              )}
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {grouped.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center text-sm text-muted-foreground">
                No capabilities match “{query}”.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {grouped.map(({ prefix, meta, permissions }) => {
                  const Icon = meta.icon;
                  return (
                    <section
                      key={prefix}
                      className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-card/60 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="flex size-7 items-center justify-center rounded-lg bg-primary/12 text-primary">
                            <Icon className="size-3.5" aria-hidden="true" />
                          </span>
                          <h3 className="text-xs font-semibold tracking-wide uppercase text-foreground">
                            {meta.label}
                          </h3>
                        </div>
                        <Badge variant="secondary" className="font-mono text-[11px]">
                          {permissions.length}
                        </Badge>
                      </div>

                      <ul className="grid gap-1.5">
                        {permissions.map((permission) => (
                          <li
                            key={permission}
                            className="flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-background/70 px-2.5 py-2"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {formatActionLabel(permission)}
                              </p>
                              <p className="truncate font-mono text-[11px] text-muted-foreground">
                                {permission}
                              </p>
                            </div>
                            <CheckCircle2
                              className="size-4 shrink-0 text-status-success-fg"
                              aria-hidden="true"
                            />
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-3 sm:justify-between">
            <span className="text-xs text-muted-foreground">
              {role.editable
                ? "Custom roles can be modified at any time."
                : "System presets are read-only; create a custom role to customize."}
            </span>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setQuery("");
                onClose();
              }}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
