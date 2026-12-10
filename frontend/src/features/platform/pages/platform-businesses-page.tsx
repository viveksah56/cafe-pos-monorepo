import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, Eye } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/data-display/status-badge";
import { RecordsTable } from "@/components/data-table/records-table";
import { ErrorState, LoadingSkeleton } from "@/components/feedback/state-views";
import { FilterBar, SearchInput } from "@/components/forms/form-section";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUpdateTenantStatus } from "@/features/platform/hooks/use-platform";
import { platformBusinessesService, type BusinessRow } from "@/features/platform/businesses/api/businesses.api";
import { errorMessage } from "@/lib/api";
import { money } from "@/lib/money";

export function PlatformBusinessesPage() {
  const { session } = useOutletContext<WorkspaceContext>();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const toggleStatus = useUpdateTenantStatus(session);

  const listQuery = useQuery({
    queryKey: ["platform", "businesses", search, statusFilter],
    queryFn: ({ signal }) => platformBusinessesService.listBusinesses({ search, status: statusFilter }, signal),
  });

  const detailQuery = useQuery({
    queryKey: ["platform", "business-detail", selectedSlug],
    enabled: Boolean(selectedSlug),
    queryFn: ({ signal }) => platformBusinessesService.getBusiness(selectedSlug!, signal),
  });

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="Business Management"
          title="Registered Businesses"
          subtitle="Search tenant cafés, inspect outlets and staff usage, and manage operational status."
          icon={<Building2 className="size-5" />}
        />

        <FilterBar>
          <SearchInput value={search} onChange={setSearch} placeholder="Search business name, slug, email..." />
          <NativeSelect aria-label="Business status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <NativeSelectOption value="">All statuses</NativeSelectOption>
            <NativeSelectOption value="active">Active</NativeSelectOption>
            <NativeSelectOption value="suspended">Suspended</NativeSelectOption>
          </NativeSelect>
        </FilterBar>

        {listQuery.isError && (
          <ErrorState message={errorMessage(listQuery.error, "Could not load businesses.")} />
        )}
        {listQuery.isPending ? (
          <LoadingSkeleton rows={4} label="Loading businesses" />
        ) : (
          <RecordsTable<BusinessRow>
            title="Businesses"
            rows={listQuery.data ?? []}
            rowKey={(row) => row.slug}
            empty="No businesses match the current filters."
            columns={[
              {
                id: "name",
                header: "Business",
                cell: ({ row }) => (
                  <div>
                    <div className="font-medium">{row.original.name}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">{row.original.slug}</div>
                  </div>
                ),
              },
              {
                id: "sub",
                header: "Subscription",
                cell: ({ row }) =>
                  row.original.subscription ? (
                    <span>
                      {row.original.subscription.planName} ({row.original.subscription.status})
                    </span>
                  ) : (
                    <span className="text-muted-foreground">None</span>
                  ),
              },
              {
                id: "counts",
                header: "Outlets / Users",
                cell: ({ row }) => (
                  <span className="font-mono">
                    {row.original.outletCount} / {row.original.userCount}
                  </span>
                ),
              },
              {
                id: "status",
                header: "Status",
                cell: ({ row }) => (
                  <StatusBadge
                    tone={row.original.status === "active" ? "success" : "danger"}
                    label={row.original.status}
                  />
                ),
              },
              {
                id: "actions",
                header: "Actions",
                cell: ({ row }) => (
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => setSelectedSlug(row.original.slug)}>
                      <Eye className="mr-1 size-3.5" /> Inspect
                    </Button>
                    {row.original.slug !== session.businessSlug && (
                      <Button
                        size="sm"
                        variant={row.original.status === "active" ? "outline" : "default"}
                        disabled={toggleStatus.isPending}
                        onClick={() => {
                          const next = row.original.status === "active" ? "suspended" : "active";
                          toggleStatus.mutate(
                            { slug: row.original.slug, status: next },
                            { onSuccess: () => toast.success(`${row.original.name} ${next}.`) },
                          );
                        }}
                      >
                        {row.original.status === "active" ? "Suspend" : "Activate"}
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}

        <Dialog open={Boolean(selectedSlug)} onOpenChange={(open) => { if (!open) setSelectedSlug(null); }}>
          <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{detailQuery.data?.name ?? selectedSlug}</DialogTitle>
            </DialogHeader>
            {detailQuery.isPending && <LoadingSkeleton rows={3} />}
            {detailQuery.data && (
              <Tabs defaultValue="overview" className="flex-col">
                <TabsList className="w-fit">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="outlets">Outlets ({detailQuery.data.outlets.length})</TabsTrigger>
                  <TabsTrigger value="users">Users ({detailQuery.data.users.length})</TabsTrigger>
                  <TabsTrigger value="billing">Subscription & invoices</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="grid gap-2 pt-2 text-xs">
                  <Card><CardContent className="grid gap-1 pt-4">
                    <div><span className="text-muted-foreground">Slug:</span> <span className="font-mono">{detailQuery.data.slug}</span></div>
                    <div><span className="text-muted-foreground">Support email:</span> {detailQuery.data.supportEmail ?? "—"}</div>
                    <div><span className="text-muted-foreground">Status:</span> {detailQuery.data.status}</div>
                    <div><span className="text-muted-foreground">Registered:</span> {new Date(detailQuery.data.createdAt).toLocaleString()}</div>
                  </CardContent></Card>
                </TabsContent>
                <TabsContent value="outlets" className="pt-2">
                  <RecordsTable
                    title="Outlets"
                    rows={detailQuery.data.outlets}
                    rowKey={(o) => o.slug}
                    empty="No outlets."
                    columns={[
                      { id: "name", header: "Outlet", cell: ({ row }) => row.original.name },
                      { id: "reg", header: "Registers", cell: ({ row }) => row.original.registerCount },
                      { id: "dev", header: "Devices", cell: ({ row }) => row.original.deviceCount },
                      { id: "status", header: "Status", cell: ({ row }) => <StatusBadge tone="success" label={row.original.status} /> },
                    ]}
                  />
                </TabsContent>
                <TabsContent value="users" className="pt-2">
                  <RecordsTable
                    title="Users"
                    rows={detailQuery.data.users}
                    rowKey={(u) => u.slug}
                    empty="No users."
                    columns={[
                      { id: "name", header: "Name", cell: ({ row }) => row.original.name },
                      { id: "email", header: "Email", cell: ({ row }) => row.original.email },
                      { id: "role", header: "Role", cell: ({ row }) => row.original.roleSlug },
                      { id: "mfa", header: "MFA", cell: ({ row }) => (row.original.mfaEnabled ? "Enabled" : "Off") },
                    ]}
                  />
                </TabsContent>
                <TabsContent value="billing" className="grid gap-3 pt-2 text-xs">
                  {detailQuery.data.subscription ? (
                    <>
                      <Card><CardContent className="pt-4">
                        <p className="font-semibold">
                          {detailQuery.data.subscription.planName} v{detailQuery.data.subscription.version} ·{" "}
                          {money(detailQuery.data.subscription.amountMinor)} / {detailQuery.data.subscription.interval}
                        </p>
                        <p className="text-muted-foreground">Status: {detailQuery.data.subscription.status}</p>
                      </CardContent></Card>
                      <RecordsTable
                        title="Subscription invoices"
                        rows={detailQuery.data.subscription.invoices}
                        rowKey={(i) => i.slug}
                        empty="No invoices."
                        columns={[
                          { id: "num", header: "Invoice", cell: ({ row }) => row.original.invoiceNumber },
                          { id: "amt", header: "Total", cell: ({ row }) => money(row.original.totalMinor) },
                          { id: "st", header: "Status", cell: ({ row }) => <StatusBadge tone={row.original.status === "paid" ? "success" : "warning"} label={row.original.status} /> },
                        ]}
                      />
                    </>
                  ) : (
                    <p className="text-muted-foreground">No subscription on record.</p>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
