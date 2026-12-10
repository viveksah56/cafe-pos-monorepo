import { Link, useOutletContext } from "react-router-dom";
import { Utensils } from "lucide-react";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { OutletWorkspaceShell } from "@/components/common/outlet-workspace-shell";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FloorPage } from "@/features/tables/pages/floor-page";
import { canOpenWorkspacePath } from "@/app/router/workspace-access";

export function WaiterDashboardPage() {
  const { session } = useOutletContext<WorkspaceContext>();

  return (
    <OutletWorkspaceShell
      session={session}
      title="Dining floor"
      icon={<Utensils className="size-5" />}
      selectLabel="Select waiter outlet"
      emptyMessage="No outlets assigned for table service."
      loadingSkeleton={
        <>
          <Skeleton className="h-20 rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
        </>
      }
      actions={() =>
        canOpenWorkspacePath(session, "/app/pos") ? (
          <Link to="/app/pos" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Take Order (POS)
          </Link>
        ) : null
      }
    >
      {(outletSlug) => <FloorPage key={outletSlug} session={session} outlet={outletSlug} />}
    </OutletWorkspaceShell>
  );
}
