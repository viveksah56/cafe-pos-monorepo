import { useEffect, useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Session } from "@/features/auth/types/session.types";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/common/page-header";
import { SurfacePanel } from "@/components/common/surface-panel";
import { buttonVariants } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useOutlets } from "@/features/outlets/hooks/use-outlets";
import { usePosStore } from "@/features/pos/state/pos.store";
import { errorMessage } from "@/lib/api";

type OutletWorkspaceShellProps = {
  session: Session;
  title: string;
  icon: ReactNode;
  selectLabel: string;
  emptyMessage: string;
  emptyActionLabel?: string;
  loadingSkeleton?: ReactNode;
  actions?: (outletSlug: string) => ReactNode;
  children: (outletSlug: string) => ReactNode;
};

export function OutletWorkspaceShell({
  session,
  title,
  icon,
  selectLabel,
  emptyMessage,
  emptyActionLabel = "Open Outlets",
  loadingSkeleton,
  actions,
  children,
}: OutletWorkspaceShellProps) {
  const outletsQuery = useOutlets(session);
  const outlets = useMemo(
    () => outletsQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [outletsQuery.data],
  );
  const selectedOutletSlug = usePosStore((s) => s.selectedOutletSlug);
  const setSelectedOutletSlug = usePosStore((s) => s.setSelectedOutletSlug);

  const activeOutlet = useMemo(
    () => outlets.find((o) => o.slug === selectedOutletSlug) ?? outlets[0] ?? null,
    [outlets, selectedOutletSlug],
  );

  useEffect(() => {
    if (!selectedOutletSlug && outlets[0]) {
      setSelectedOutletSlug(outlets[0].slug);
    }
  }, [outlets, selectedOutletSlug, setSelectedOutletSlug]);

  if (outletsQuery.isPending) {
    return (
      <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
        {loadingSkeleton ?? (
          <>
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-[480px] rounded-xl" />
          </>
        )}
      </div>
    );
  }

  if (outletsQuery.isError) {
    return (
      <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
        <ErrorState
          title="Could not load outlets"
          message={errorMessage(outletsQuery.error, "Could not load outlets.")}
          onRetry={() => void outletsQuery.refetch()}
        />
      </div>
    );
  }

  if (!activeOutlet) {
    return (
      <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
        <SurfacePanel>
          <EmptyState
            icon={icon}
            title={emptyMessage}
            description="Select or create an outlet before opening this workspace."
            action={
              <Link to="/outlets" className={buttonVariants({ size: "sm" })}>
                {emptyActionLabel}
              </Link>
            }
          />
        </SurfacePanel>
      </div>
    );
  }

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
      <PageHeader
        kicker={activeOutlet.name}
        title={title}
        subtitle={`${activeOutlet.currency} · ${activeOutlet.timeZone}`}
        icon={icon}
        actions={
          <>
            {outlets.length > 1 && (
              <Select
                value={activeOutlet.slug}
                onValueChange={(value) => {
                  if (value) setSelectedOutletSlug(value);
                }}
              >
                <SelectTrigger size="sm" className="h-8 min-w-[140px] font-mono text-xs" aria-label={selectLabel}>
                  <SelectValue>{activeOutlet.name}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {outlets.map((o) => (
                      <SelectItem key={o.slug} value={o.slug}>
                        {o.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
            {actions?.(activeOutlet.slug)}
          </>
        }
      />

      {children(activeOutlet.slug)}
    </div>
  );
}
