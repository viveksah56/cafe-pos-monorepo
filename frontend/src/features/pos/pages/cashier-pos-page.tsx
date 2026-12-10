import { Link, useOutletContext } from "react-router-dom";
import { Store } from "lucide-react";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { OutletWorkspaceShell } from "@/components/common/outlet-workspace-shell";
import { buttonVariants } from "@/components/ui/button";
import { CounterPage } from "@/features/pos/pages/counter-page";

export function CashierPosPage() {
  const { session } = useOutletContext<WorkspaceContext>();

  return (
    <OutletWorkspaceShell
      session={session}
      title="Cash counter"
      icon={<Store className="size-5" />}
      selectLabel="Select POS outlet"
      emptyMessage="No outlets available for POS billing."
      emptyActionLabel="Open Outlet Directory"
      actions={(outletSlug) =>
        session.permissions.includes("bill.view") ? (
          <Link
            to={`/outlets/${outletSlug}/billing`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Open billing
          </Link>
        ) : null
      }
    >
      {(outletSlug) => <CounterPage key={outletSlug} session={session} outlet={outletSlug} />}
    </OutletWorkspaceShell>
  );
}
