import { Outlet,useLocation,useOutletContext } from "react-router-dom";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { UnauthorizedPage } from "@/features/auth/pages/unauthorized-page";
import { canOpenWorkspacePath } from "@/app/router/workspace-access";

export function PermissionRoute() {
  const context = useOutletContext<WorkspaceContext>();
  const { pathname } = useLocation();
  return canOpenWorkspacePath(context.session, pathname)
    ? <Outlet context={context} />
    : <UnauthorizedPage />;
}
