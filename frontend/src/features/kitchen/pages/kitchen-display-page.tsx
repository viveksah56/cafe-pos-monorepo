import { useOutletContext } from "react-router-dom";
import { Flame } from "lucide-react";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { OutletWorkspaceShell } from "@/components/common/outlet-workspace-shell";
import { PrepPage } from "@/features/kitchen/pages/prep-page";

export function KitchenDisplayPage() {
  const { session } = useOutletContext<WorkspaceContext>();

  return (
    <OutletWorkspaceShell
      session={session}
      title="Preparation board"
      icon={<Flame className="size-5" />}
      selectLabel="Select KDS outlet"
      emptyMessage="No outlets configured for Kitchen Display."
    >
      {(outletSlug) => <PrepPage key={outletSlug} session={session} outlet={outletSlug} />}
    </OutletWorkspaceShell>
  );
}
