import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/data-display/status-badge";
import { RecordsTable } from "@/components/data-table/records-table";
import { ErrorState, LoadingSkeleton } from "@/components/feedback/state-views";
import { buttonVariants } from "@/components/ui/button";
import { platformSecurityService } from "@/features/platform/security/api/security.api";
import { errorMessage } from "@/lib/api";

export function PlatformSecurityPage() {
  const admins = useQuery({
    queryKey: ["platform", "administrators"],
    queryFn: ({ signal }) => platformSecurityService.listAdministrators(signal),
  });
  const events = useQuery({
    queryKey: ["platform", "security-events"],
    queryFn: ({ signal }) => platformSecurityService.listSecurityEvents(signal),
  });

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          kicker="Security & Governance"
          title="Administrators & Security Events"
          subtitle="Monitor platform administrator MFA posture and immutable security audit events."
          icon={<ShieldCheck className="size-5" />}
          actions={
            <Link to="/audit" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Open full audit explorer
            </Link>
          }
        />

        {admins.isError && <ErrorState message={errorMessage(admins.error, "Could not load administrators.")} />}
        {admins.isPending ? <LoadingSkeleton rows={2} /> : (
          <RecordsTable
            title="Platform administrators"
            rows={admins.data ?? []}
            rowKey={(a) => a.slug}
            empty="No platform administrators found."
            columns={[
              { id: "name", header: "Administrator", cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-xs text-muted-foreground">{row.original.email}</div></div> },
              { id: "mfa", header: "MFA Status", cell: ({ row }) => <StatusBadge tone={row.original.mfaEnabled ? "success" : "warning"} label={row.original.mfaEnabled ? "Enrolled" : "Not enrolled"} /> },
              { id: "active", header: "Account", cell: ({ row }) => <StatusBadge tone={row.original.active ? "success" : "danger"} label={row.original.active ? "Active" : "Suspended"} /> },
            ]}
          />
        )}

        {events.isError && <ErrorState message={errorMessage(events.error, "Could not load security events.")} />}
        {events.isPending ? <LoadingSkeleton rows={3} /> : (
          <RecordsTable
            title="Recent security & administrative events"
            rows={events.data ?? []}
            rowKey={(e) => e.slug}
            empty="No events recorded."
            columns={[
              { id: "action", header: "Action", cell: ({ row }) => <span className="font-mono text-xs">{row.original.action}</span> },
              { id: "actor", header: "Actor", cell: ({ row }) => row.original.actorSlug },
              { id: "target", header: "Resource", cell: ({ row }) => row.original.targetSlug ?? "—" },
              { id: "outcome", header: "Outcome", cell: ({ row }) => <StatusBadge tone={row.original.outcome === "success" ? "success" : "danger"} label={row.original.outcome} /> },
              { id: "at", header: "Timestamp", cell: ({ row }) => new Date(row.original.createdAt).toLocaleString() },
            ]}
          />
        )}
      </div>
    </div>
  );
}
