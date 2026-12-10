import { useEntitlements } from "@/features/subscriptions/hooks/use-entitlements";
import { Card,CardContent,CardHeader,CardTitle } from "@/components/ui/card";
import { KpiCard } from "@/components/common/kpi-card";
import { RolePermissionsDialog } from "@/features/staff/components/role-permissions-dialog";
import { memo,useMemo,useState } from "react";
import { useInfiniteQuery,useMutation } from "@tanstack/react-query";
import { UsersRound } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Switch } from "@/components/ui/switch";
import { Field,FieldLabel } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Session } from "@/features/auth/types/session.types";
import { useOutlets } from "@/features/outlets/hooks/use-outlets";
import { errorMessage } from "@/lib/api";
import { staffService } from "@/features/staff/api/staff.api";
import { ChoiceField,OperationDialog,TextField } from "@/components/dialogs/operation-dialog";
import { RecordsTable,type RecordsColumn } from "@/components/data-table/records-table";

type Member = { slug: string; displayName: string; roleSlug: string; status: "active" | "suspended" | "removed"; outletSlugs: string[] };
type Role = { slug: string; name: string; permissions: string[]; assignable: boolean; editable: boolean };
type Command = { path: string; body: unknown; method?: "post" | "put" };
type Selection = { kind: "invite" } | { kind: "reset" | "status" | "assign"; member: Member };

const RoleMatrix = memo(function RoleMatrix({ roles, grants }: { roles: Role[]; grants: string[] }) {
  const columns: RecordsColumn<{ permission: string }>[] = [
    { accessorKey: "permission", header: "Capability" },
    ...roles.map(({ slug, name, permissions }): RecordsColumn<{ permission: string }> => {
      const granted = new Set(permissions);
      return {
        id: slug, header: name, cell: ({ row }) => granted.has(row.original.permission)
          ? <Badge variant="outline" className="text-success">Granted</Badge>
          : <span className="text-muted-foreground">—</span>,
      };
    }),
  ];
  return <RecordsTable title="Role capability matrix" rows={grants.map((permission) => ({ permission }))}
    columns={columns} rowKey={({ permission }) => permission} empty="No permissions found." />;
});

function useStaffList<T>(session: Session, path: string, permission: string) {
  return useInfiniteQuery({
    queryKey: ["staff-access", session.businessSlug, session.userSlug, path],
    enabled: session.permissions.includes(permission),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => staffService.listPage<T>(path, pageParam, signal),
    getNextPageParam: (page) => page.meta.pagination.nextCursor,
  });
}

export function StaffPage({ session }: { session: Session }) {
  const staffQuota = useEntitlements(session).data?.limits.max_staff;
  const members = useStaffList<Member>(session, "/staff/memberships", "staff.view");
  const roles = useStaffList<Role>(session, "/roles", "roles.view");
  const outlets = useOutlets(session);
  const [roleEditor, setRoleEditor] = useState<{ source?: Role; update: boolean }>();
  const [roleDetail, setRoleDetail] = useState<Role>();
  const [dialog, setDialog] = useState<Selection>();
  const [secret, setSecret] = useState<{ kind: "invite" | "reset"; token: string; expiresAt: string }>();
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState<{ command: Command; key: string }>();
  const [expiry, setExpiry] = useState("");
  const capabilities = roles.data?.pages[0]?.meta.capabilities ?? [];
  const [chosenGrants, setChosenGrants] = useState<string[]>([]);
  const records = members.data?.pages.flatMap(({ data }) => data) ?? [];
  const roleRows = useMemo(() => roles.data?.pages.flatMap(({ data }) => data) ?? [], [roles.data]);
  const locations = outlets.data?.pages.flatMap(({ data }) => data) ?? [];
  const has = (permission: string) => session.permissions.includes(permission);
  const invitation = dialog?.kind === "invite";
  const edited = dialog && !invitation && "member" in dialog ? dialog.member : undefined;
  const nextStatus = edited?.status === "suspended" ? "active" : "suspended";
  const mutation = useMutation({
    mutationFn: async ({ command, key }: { command: Command; key: string }) =>
      (await staffService.runCommand({
        path: command.path,
        method: command.method,
        body: command.body,
        csrfToken: session.csrfToken,
        idempotencyKey: key,
      })).data,
    onSuccess: (result) => {
      const token = result.inviteToken ?? result.resetToken;
      if (token && result.expiresAt) {
        setSecret({ kind: result.inviteToken ? "invite" : "reset", token, expiresAt: result.expiresAt });
        setCopied(false);
      }
      setDraft(undefined);
      setDialog(undefined);
      mutation.reset();
      if (roleEditor) {
        setRoleEditor(undefined);
        void roles.refetch();
      } else {
        void members.refetch();
      }
    },
  });
  function select(next?: Selection) {
    setExpiry("");
    setDraft(undefined);
    mutation.reset();
    setDialog(next);
  }
  function editRole(source?: Role, update = false) {
    setChosenGrants(source?.permissions.filter((permission) => capabilities.includes(permission)) ?? []);
    mutation.reset();
    setDraft(undefined);
    setRoleEditor({ source, update });
  }
  const columns: RecordsColumn<Member>[] = [
    { accessorKey: "displayName", header: "Name" },
    { accessorKey: "roleSlug", header: "Role", cell: ({ row }) => roleRows.find((role) => role.slug === row.original.roleSlug)?.name ?? row.original.roleSlug },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge className="capitalize" variant="outline">{row.original.status}</Badge> },
    { id: "outlets", header: "Outlets", cell: ({ row }) => row.original.outletSlugs.map((slug) => locations.find((item) => item.slug === slug)?.name ?? slug).join(", ") || "—" },
    {
      id: "actions", header: "Actions", cell: ({ row }) => {
        const member = row.original;
        return has("staff.manage") && member.slug !== session.userSlug && member.status !== "removed" && roleRows.some((role) => role.slug === member.roleSlug && role.assignable)
          ? <div className="flex gap-2">
            {member.status === "active" && session.roleSlug === "role-owner" && <Button type="button" size="sm" variant="outline" onClick={() => select({ kind: "reset", member })}>Reset password</Button>}
            <Button type="button" size="sm" variant="outline" onClick={() => select({ kind: "assign", member })}>Change role</Button>
            <Button type="button" size="sm" variant="outline" disabled={member.status === "suspended" && staffQuota?.canCreate === false} onClick={() => select({ kind: "status", member })}>{member.status === "active" ? "Suspend" : "Reactivate"}</Button>
          </div> : null;
      }
    },
  ];
  const redeemUrl = secret ? new URL(secret.kind === "invite" ? "/accept-invitation" : "/reset-password", window.location.origin) : undefined;
  if (redeemUrl && secret) redeemUrl.hash = new URLSearchParams({ token: secret.token }).toString();
  const assignable = roleRows.filter((role) => role.assignable);
  const grants = useMemo(() => Array.from(new Set(roleRows.flatMap(({ permissions }) => permissions))).sort(), [roleRows]);
  return <div id="main-content" tabIndex={-1} className="workspace-content grid gap-5">
    <PageHeader title="Roles and staff access" subtitle="Review role capabilities and outlet assignments." icon={<UsersRound aria-hidden />}
      actions={<>
        {has("roles.manage") && <Button variant="outline" type="button" disabled={!capabilities.length} onClick={() => editRole()}>Create role</Button>}
        {has("staff.invite") && <Button type="button" disabled={!assignable.length || !locations.length || staffQuota?.canCreate === false} onClick={() => select({ kind: "invite" })}>Invite staff</Button>}
      </>} />
    {(members.isError || roles.isError || outlets.isError) && <div role="alert" className="flex flex-wrap gap-2">
      <p>Could not load every staff record.</p><Button type="button" variant="outline" onClick={() => {
        if (members.isError) void members.refetch();
        if (roles.isError) void roles.refetch();
        if (outlets.isError) void outlets.refetch();
      }}>Retry</Button>
    </div>}
    {has("roles.view") && <section className="grid min-w-0 gap-4" aria-label="Roles and permissions">
      {roles.isPending && <p role="status">Loading roles…</p>}
      <div className="grid gap-2 sm:grid-cols-2 @3xl:grid-cols-3">
        <KpiCard label="Roles loaded" value={roleRows.length} />
        <KpiCard label="Assignable roles" value={assignable.length} />
        <KpiCard label="Permission types" value={grants.length} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 @4xl:grid-cols-3">
        {roleRows.map((role) => <Card size="sm" key={role.slug}>
          <CardHeader><CardTitle className="flex flex-wrap items-center justify-between gap-2">
            {role.name}<Badge variant="outline">{role.assignable ? "Assignable" : "Restricted"}</Badge>
          </CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground">{role.permissions.length} capabilities</span>
            <Button size="sm" variant="outline" type="button" onClick={() => setRoleDetail(role)}>View permissions</Button>
          </CardContent>
        </Card>)}
      </div>
      {roles.hasNextPage && <Button className="justify-self-start" variant="outline" disabled={roles.isFetchingNextPage} onClick={() => void roles.fetchNextPage()}>More roles</Button>}
      {roleRows.length > 0 && <RoleMatrix roles={roleRows} grants={grants} />}
      <RolePermissionsDialog
        role={roleDetail}
        canManage={has("roles.manage")}
        onClose={() => setRoleDetail(undefined)}
        onEditRole={(role) => editRole(role, role.editable)}
      />
    </section>}
    {has("staff.view") && <section className="grid gap-2" aria-label="Team">
      {members.isPending ? <p role="status">Loading staff…</p> : <RecordsTable title="Staff" rows={records} columns={columns} rowKey={(row) => row.slug} empty="No staff in scope." />}
      {members.hasNextPage && <Button className="justify-self-start" variant="outline" disabled={members.isFetchingNextPage} onClick={() => void members.fetchNextPage()}>More staff</Button>}
    </section>}
    {roleEditor && <OperationDialog open wide title={roleEditor.update ? "Edit permissions" : "Create custom role"}
      description="Choose the capabilities that staff assigned to this role can use within their existing outlet access."
      confirm="Save role" pending={mutation.isPending} error={mutation.isError ? errorMessage(mutation.error, "Could not save the role.") : undefined}
      onOpenChange={(open) => { if (!open) { setRoleEditor(undefined); mutation.reset(); } }}
      submit={(form) => {
        const source = roleEditor.update ? roleEditor.source : undefined;
        const command: Command = {
          path: source ? "/roles/" + source.slug : "/roles", method: source ? "put" : "post",
          body: {
            name: form.get("name"), permissions: chosenGrants, ...(source ? {
              expectedName: source.name, expectedPermissions: source.permissions,
            } : {})
          },
        };
        const attempt = draft && JSON.stringify(draft.command) === JSON.stringify(command) ? draft : { command, key: crypto.randomUUID() };
        setDraft(attempt);
        mutation.mutate(attempt);
      }}>
      <TextField name="name" label="Role name" maxLength={160} defaultValue={roleEditor.source ? roleEditor.source.name + (roleEditor.update ? "" : " copy") : undefined} />
      <p className="text-sm text-muted-foreground">{chosenGrants.length} selected permissions</p>
      <div className="grid gap-2 sm:grid-cols-2">{capabilities.map((permission) =>
        <Field key={permission} orientation="horizontal" className="min-w-0 justify-between rounded-lg border bg-muted p-3">
          <FieldLabel htmlFor={"grant-" + permission} className="wrap-break-word">{permission}</FieldLabel>
          <Switch id={"grant-" + permission} disabled={mutation.isPending} checked={chosenGrants.includes(permission)} onCheckedChange={(enabled) =>
            setChosenGrants((previous) => enabled ? [...previous, permission] : previous.filter((grant) => grant !== permission))} />
        </Field>)}</div>
    </OperationDialog>}
    {dialog && <OperationDialog open title={invitation ? "Invite staff" : dialog.kind === "reset" ? "Issue password reset" : dialog.kind === "assign" ? "Change staff role" : nextStatus === "active" ? "Reactivate staff" : "Suspend staff"}
      description={invitation ? "Create a one-use link for a staff member and their assigned outlet." : `Confirm this account action for ${edited?.displayName}.`}
      pending={mutation.isPending} error={mutation.isError ? errorMessage(mutation.error, "Could not confirm the account change.") : undefined}
      onOpenChange={(open) => { if (!open) select(); }}
      submit={(form) => {
        let command: Command;
        if (invitation) {
          const expiresAt = expiry || new Date(Date.now() + 86_400_000).toISOString();
          setExpiry(expiresAt);
          command = {
            path: "/staff/invitations", body: {
              identifier: form.get("email"), roleSlug: form.get("role"), outletSlugs: [form.get("outlet")],
              stationSlugs: String(form.get("stations") ?? "").split(/[\s,]+/).filter(Boolean), expiresAt
            }
          };
        } else if (dialog.kind === "reset") command = { path: "/staff/memberships/" + edited!.slug + "/password-reset", body: {} };
        else command = {
          path: "/staff/memberships/" + edited!.slug, method: "put", body: {
            roleSlug: dialog.kind === "assign" ? form.get("role") : edited!.roleSlug, outletSlugs: edited!.outletSlugs,
            status: dialog.kind === "assign" ? edited!.status : nextStatus,
          }
        };
        const attempt = draft && JSON.stringify(draft.command) === JSON.stringify(command) ? draft : { command, key: crypto.randomUUID() };
        setDraft(attempt);
        mutation.mutate(attempt);
      }}>
      {dialog.kind === "assign" && <ChoiceField defaultValue={edited?.roleSlug} name="role" label="New role" options={assignable.map(({ slug, name }) => ({ value: slug, label: name }))} />}
      {invitation && <>
        <TextField name="email" label="Staff email" type="email" maxLength={254} />
        <ChoiceField name="role" label="Role" options={assignable.map(({ slug, name }) => ({ value: slug, label: name }))} />
        <ChoiceField name="outlet" label="Outlet" options={locations.map(({ slug, name }) => ({ value: slug, label: name }))} />
        <TextField name="stations" label="Station slugs (optional, separated by commas)" required={false} />
      </>}
    </OperationDialog>}
    {secret && redeemUrl && <section className="grid gap-2 rounded-lg border bg-card p-4" aria-label="One-use account link">
      <p>Copy this link for the intended staff member. It expires {new Date(secret.expiresAt).toLocaleString()}.</p>
      <input readOnly aria-label="One-use account link" className="w-full rounded-md border px-2 py-1" value={redeemUrl.href} onFocus={(event) => event.currentTarget.select()} />
      <div className="flex gap-2">
        <Button type="button" onClick={() => { void navigator.clipboard.writeText(redeemUrl.href).then(() => setCopied(true)).catch(() => setCopied(false)); }}>{copied ? "Copied" : "Copy link"}</Button>
        <Button type="button" variant="outline" onClick={() => setSecret(undefined)}>Dismiss</Button>
      </div>
    </section>}
  </div>;
}
