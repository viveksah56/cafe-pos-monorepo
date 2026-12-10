import { LayoutDashboard, ShieldAlert, Store } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { ROUTES } from "@/app/router/routes";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { SurfacePanel, SurfacePanelBody } from "@/components/common/surface-panel";
import { buttonVariants } from "@/components/ui/button";
import { canOpenWorkspacePath, defaultRouteForSession } from "@/app/router/workspace-access";

export function UnauthorizedPage() {
  const { session } = useOutletContext<WorkspaceContext>();
  const home = defaultRouteForSession(session);
  const canBrowse = canOpenWorkspacePath(session, ROUTES.OUTLETS);

  return (
    <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
      <PageHeader
        title="Workspace access required"
        subtitle="This route is restricted by your active role or outlet assignment."
        icon={<ShieldAlert aria-hidden />}
        badge={<StatusBadge tone="warning" dot>Restricted</StatusBadge>}
      />
      <SurfacePanel className="max-w-2xl">
        <SurfacePanelBody className="grid gap-5">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your role or outlet assignment does not include this page. Choose an authorized workspace from the navigation rail, or ask your business administrator for access.
          </p>
          {(home !== ROUTES.UNAUTHORIZED || canBrowse) && (
            <div className="flex flex-wrap gap-2.5">
              {home !== ROUTES.UNAUTHORIZED && (
                <Link to={home} className={buttonVariants()}>
                  <LayoutDashboard data-icon="inline-start" />
                  <span>Return to my dashboard</span>
                </Link>
              )}
              {canBrowse && home !== ROUTES.OUTLETS && (
                <Link to={ROUTES.OUTLETS} className={buttonVariants({ variant: "outline" })}>
                  <Store data-icon="inline-start" />
                  <span>Browse my outlets</span>
                </Link>
              )}
            </div>
          )}
        </SurfacePanelBody>
      </SurfacePanel>
    </div>
  );
}
