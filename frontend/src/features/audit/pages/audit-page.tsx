import { PageHeader } from "@/components/common/page-header";
import { KpiCard } from "@/components/common/kpi-card";
import { StatStrip } from "@/components/common/stat-strip";
import { useEffect,useRef,useState } from "react";
import { Download,Laptop,Search,ShieldAlert,ShieldCheck,Smartphone,Terminal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button,buttonVariants } from "@/components/ui/button";
import { Card,CardContent,CardHeader,CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow } from "@/components/ui/table";
import type { Session } from "@/features/auth/types/session.types";
import { Link } from "react-router-dom";
import { useAuditLogs,useAuditSummary } from "@/features/audit/hooks/use-audit";
import { auditService } from "@/features/audit/api/audit.api";
import { type AuditFilters } from "@/features/audit/types/audit.types";

function DeviceIcon({ type }: { type: string | null }) {
  if (type === "mobile" || type === "tablet") return <Smartphone className="size-3.5 text-muted-foreground" aria-hidden="true" />;
  if (type === "pos_terminal" || type === "api_client") return <Terminal className="size-3.5 text-muted-foreground" aria-hidden="true" />;
  return <Laptop className="size-3.5 text-muted-foreground" aria-hidden="true" />;
}

function outcomeVariant(outcome: "success" | "denied" | "failed") {
  if (outcome === "denied") return "destructive";
  if (outcome === "failed") return "secondary";
  return "outline";
}

export function AuditPage({ session }: { session: Session }) {
  const [outcome, setOutcome] = useState<AuditFilters["outcome"]>(undefined);
  const [actorType, setActorType] = useState<AuditFilters["actorType"]>(undefined);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string>();
  const inspector = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const logs = useAuditLogs(session, { outcome, actorType, q: query });
  const summary = useAuditSummary(session);
  const rows = logs.data?.pages.flatMap((page) => page.data) ?? [];
  const selected = rows.find(({ slug }) => slug === selectedSlug) ?? rows[0];
  const fiscalOutlet = selected?.outletSlug ?? session.outletSlugs[0];
  const canExport = session.permissions.includes("reports.export");
  const [exporting, setExporting] = useState(false);

  async function downloadExport(format: "csv" | "json") {
    if (!canExport || exporting) return;
    setExporting(true);
    try {
      const result = await auditService.createExport({ format, outcome, actorType });
      const blob = new Blob([result.content], {
        type: format === "csv" ? "text/csv;charset=utf-8;" : "application/json;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${result.slug}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content">
      <div className="page-flow">
        <PageHeader
          title="Audit log"
          subtitle="Review activity across your assigned workspace."
          icon={<ShieldCheck aria-hidden />}
          actions={canExport ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" disabled={exporting} onClick={() => void downloadExport("csv")}>
                <Download className="mr-1.5 size-3.5" aria-hidden="true" />
                Export CSV
              </Button>
              <Button type="button" size="sm" variant="outline" disabled={exporting} onClick={() => void downloadExport("json")}>
                <Download className="mr-1.5 size-3.5" aria-hidden="true" />
                Export JSON
              </Button>
            </div>
          ) : undefined}
        />
        {summary.data && <StatStrip columns={3}>
          <KpiCard label="Successful events" value={summary.data.outcomes.success ?? 0} tone="primary" icon={<ShieldCheck />} />
          <KpiCard label="Denied attempts" value={summary.data.outcomes.denied ?? 0} tone="danger" icon={<ShieldAlert />} />
          <KpiCard label="Failed authentication" value={summary.data.outcomes.failed ?? 0} tone="warning" icon={<ShieldAlert />} />
        </StatStrip>}

        <div className="grid min-w-0 items-start gap-4 @5xl:grid-cols-[minmax(0,1fr)_18rem]">
          <section className="surface-panel min-w-0" aria-labelledby="audit-events-heading">
            <div className="directory-header flex-wrap gap-3">
              <div>
                <h2 id="audit-events-heading" className="text-lg font-semibold">Recorded events</h2>
                <p className="mt-1 text-sm text-muted-foreground">Append-only events scoped to your business and permitted outlets.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(["all", "success", "denied", "failed"] as const).map((item) => {
                  const active = (item === "all" && !outcome) || outcome === item;
                  return (
                    <Button
                      key={item}
                      type="button"
                      size="sm"
                      variant={active ? "default" : "outline"}
                      onClick={() => setOutcome(item === "all" ? undefined : item)}
                    >
                      {item === "all" ? "All outcomes" : item}
                    </Button>
                  );
                })}
                {(["all", "staff", "device"] as const).map((item) => {
                  const active = (item === "all" && !actorType) || actorType === item;
                  return (
                    <Button
                      key={item}
                      type="button"
                      size="sm"
                      variant={active ? "secondary" : "ghost"}
                      onClick={() => setActorType(item === "all" ? undefined : item)}
                    >
                      {item === "all" ? "All actors" : item}
                    </Button>
                  );
                })}
                <div className="relative w-full sm:max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input
                    type="search"
                    aria-label="Search audit events"
                    placeholder="Search action, email, IP, ref"
                    className="pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {logs.isPending ? (
              <div className="grid gap-3 p-4" role="status" aria-label="Loading audit logs">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : logs.isError && rows.length === 0 ? (
              <div className="empty-state" role="alert">
                <ShieldAlert aria-hidden="true" />
                <p>Could not load audit events.</p>
                <Button type="button" variant="outline" onClick={() => void logs.refetch()}>Retry</Button>
              </div>
            ) : rows.length === 0 ? (
              <div className="empty-state">
                <ShieldCheck aria-hidden="true" />
                <h3>No matching audit events</h3>
              </div>
            ) : (
              <Table aria-label="Audit log events">
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Actor & Role</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>Device & Network</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.slug} data-state={row.slug === selected?.slug ? "selected" : undefined}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {new Date(row.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{row.actorEmail ?? row.deviceSlug ?? row.actorUserSlug ?? row.actorType}</div>
                        <div className="text-xs text-muted-foreground">
                          {row.actorRoleSlug ?? row.actorType}{row.outletSlug ? ` · ${row.outletSlug}` : ""}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-mono text-xs">{row.action}</div>
                        {(row.requiredPermission || row.targetSlug) && (
                          <div className="text-xs text-muted-foreground">
                            {[row.requiredPermission, row.targetSlug].filter(Boolean).join(" · ")}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={outcomeVariant(row.outcome)}>{row.outcome}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-xs">
                          <DeviceIcon type={row.deviceType} />
                          <span>{[row.deviceOs, row.deviceBrowser].filter(Boolean).join(" · ") || "Unknown"}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {[row.ipAddress, row.requestRef].filter(Boolean).join(" · ")}
                        </div>
                      </TableCell>
                      <TableCell><Button type="button" size="sm" variant="ghost" aria-controls="audit-event-details" aria-pressed={row.slug === selected?.slug}
                        onClick={() => { setSelectedSlug(row.slug); inspector.current?.focus(); }}>Inspect</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {logs.hasNextPage && (
              <div className="p-4">
                <Button type="button" variant="outline" disabled={logs.isFetchingNextPage} onClick={() => void logs.fetchNextPage()}>
                  {logs.isFetchingNextPage ? "Loading…" : "Load more events"}
                </Button>
              </div>
            )}
          </section>
          {selected && <Card size="sm" id="audit-event-details" ref={inspector} tabIndex={-1} aria-label="Selected audit event">
            <CardHeader>
              <CardTitle>Event details</CardTitle>
              <Badge variant={outcomeVariant(selected.outcome)}>{selected.outcome}</Badge>
            </CardHeader>
            <CardContent className="grid gap-4">
              <p className="wrap-break-word font-mono text-sm">{selected.action}</p>
              <dl className="grid gap-3 text-xs">
                {[
                  ["Recorded", new Date(selected.createdAt).toLocaleString()],
                  ["Actor", selected.actorEmail ?? selected.actorUserSlug ?? selected.deviceSlug ?? selected.actorType],
                  ["Outlet", selected.outletSlug],
                  ["Permission", selected.requiredPermission],
                  ["Target", selected.targetSlug],
                  ["Request reference", selected.requestRef],
                ].map(([label, value]) => value && <div key={label} className="grid gap-0.5">
                  <dt className="text-muted-foreground">{label}</dt><dd className="wrap-break-word font-mono">{value}</dd>
                </div>)}
              </dl>
              {fiscalOutlet && session.outletSlugs.includes(fiscalOutlet) && session.permissions.includes("fiscal.view") &&
                <Link className={buttonVariants({ variant: "outline" })} to={"/outlets/" + fiscalOutlet + "/fiscal"}>Review fiscal documents</Link>}
            </CardContent>
          </Card>}
        </div>
      </div>
    </div>
  );
}
