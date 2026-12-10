import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UsersRound } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/data-display/status-badge";
import { RecordsTable } from "@/components/data-table/records-table";
import { ErrorState, LoadingSkeleton } from "@/components/feedback/state-views";
import { SearchInput } from "@/components/forms/form-section";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { platformDirectoryService } from "@/features/platform/directory/api/directory.api";
import { errorMessage } from "@/lib/api";

export function PlatformDirectoryPage() {
  const { session } = useOutletContext<WorkspaceContext>();
  const cache = useQueryClient();
  const [search, setSearch] = useState("");

  const outlets = useQuery({
    queryKey: ["platform", "outlets"],
    queryFn: ({ signal }) => platformDirectoryService.listOutlets(signal),
  });
  const users = useQuery({
    queryKey: ["platform", "users", search],
    queryFn: ({ signal }) => platformDirectoryService.listUsers(search, signal),
  });
  const devices = useQuery({
    queryKey: ["platform", "devices"],
    queryFn: ({ signal }) => platformDirectoryService.listDevices(signal),
  });

  const userMutation = useMutation({
    mutationFn: ({ slug, active }: { slug: string; active: boolean }) =>
      platformDirectoryService.setUserStatus(slug, active),
    onSuccess: () => {
      toast.success("User status updated.");
      void cache.invalidateQueries({ queryKey: ["platform", "users"] });
    },
  });

  const deviceMutation = useMutation({
    mutationFn: (slug: string) => platformDirectoryService.revokeDevice(slug),
    onSuccess: () => {
      toast.success("Device revoked.");
      void cache.invalidateQueries({ queryKey: ["platform", "devices"] });
    },
  });

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="Business Management"
          title="Outlets, Users & Devices"
          subtitle="Platform-wide branch directory, global identities, MFA posture, and enrolled hardware."
          icon={<UsersRound className="size-5" />}
        />

        <Tabs defaultValue="outlets" className="flex-col">
          <TabsList className="w-fit">
            <TabsTrigger value="outlets">Outlets</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="devices">Devices</TabsTrigger>
          </TabsList>

          <TabsContent value="outlets" className="pt-2">
            {outlets.isError && <ErrorState message={errorMessage(outlets.error, "Could not load outlets.")} />}
            {outlets.isPending ? <LoadingSkeleton rows={3} /> : (
              <RecordsTable
                title="Platform outlets"
                rows={outlets.data ?? []}
                rowKey={(o) => o.slug}
                empty="No outlets found."
                columns={[
                  { id: "name", header: "Outlet", cell: ({ row }) => row.original.name },
                  { id: "biz", header: "Business", cell: ({ row }) => row.original.businessName },
                  { id: "reg", header: "Registers", cell: ({ row }) => row.original.registerCount },
                  { id: "dev", header: "Devices", cell: ({ row }) => row.original.deviceCount },
                  { id: "st", header: "Status", cell: ({ row }) => <StatusBadge tone={row.original.status === "active" ? "success" : "neutral"} label={row.original.status} /> },
                ]}
              />
            )}
          </TabsContent>

          <TabsContent value="users" className="grid gap-3 pt-2">
            <SearchInput value={search} onChange={setSearch} placeholder="Search user email or name..." />
            {users.isError && <ErrorState message={errorMessage(users.error, "Could not load users.")} />}
            {users.isPending ? <LoadingSkeleton rows={3} /> : (
              <RecordsTable
                title="Global user accounts"
                rows={users.data ?? []}
                rowKey={(u) => u.slug}
                empty="No users found."
                columns={[
                  { id: "user", header: "User", cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-xs text-muted-foreground">{row.original.email}</div></div> },
                  { id: "biz", header: "Business", cell: ({ row }) => row.original.businessName },
                  { id: "role", header: "Role", cell: ({ row }) => row.original.roleSlug },
                  { id: "mfa", header: "MFA", cell: ({ row }) => <StatusBadge tone={row.original.mfaEnabled ? "success" : "warning"} label={row.original.mfaEnabled ? "Enabled" : "Not enrolled"} /> },
                  {
                    id: "action",
                    header: "Action",
                    cell: ({ row }) =>
                      row.original.slug !== session.userSlug && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={userMutation.isPending}
                          onClick={() => userMutation.mutate({ slug: row.original.slug, active: !row.original.active })}
                        >
                          {row.original.active ? "Suspend" : "Reactivate"}
                        </Button>
                      ),
                  },
                ]}
              />
            )}
          </TabsContent>

          <TabsContent value="devices" className="pt-2">
            {devices.isError && <ErrorState message={errorMessage(devices.error, "Could not load devices.")} />}
            {devices.isPending ? <LoadingSkeleton rows={3} /> : (
              <RecordsTable
                title="Enrolled POS & KDS devices"
                rows={devices.data ?? []}
                rowKey={(d) => d.slug}
                empty="No devices enrolled."
                columns={[
                  { id: "label", header: "Device", cell: ({ row }) => row.original.label },
                  { id: "biz", header: "Business / Outlet", cell: ({ row }) => `${row.original.businessName} · ${row.original.outletName}` },
                  { id: "st", header: "Status", cell: ({ row }) => <StatusBadge tone={row.original.status === "active" ? "success" : "danger"} label={row.original.status} /> },
                  {
                    id: "action",
                    header: "Action",
                    cell: ({ row }) =>
                      row.original.status === "active" && (
                        <Button size="sm" variant="outline" disabled={deviceMutation.isPending} onClick={() => deviceMutation.mutate(row.original.slug)}>
                          Revoke
                        </Button>
                      ),
                  },
                ]}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
