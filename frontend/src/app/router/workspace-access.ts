import { matchPath } from "react-router-dom";
import type { Session } from "@/features/auth/types/session.types";
import { counterSalePermissions,hasAnyPermission,hasPermission } from "@/lib/permissions";
import { canOpenOutletWorkspace,outletWorkspaceModes } from "./outlet-navigation";
import { ROUTES } from "./routes";

const workspacePermissions: Record<string, readonly string[]> = {
  [ROUTES.PLATFORM_SUBSCRIPTIONS]: ["platform.manage"],
  "/platform-admin/subscription": ["platform.manage"],
  [ROUTES.PLATFORM_ADMIN_DASHBOARD]: ["platform.manage"],
  [ROUTES.PLATFORM_BUSINESSES]: ["platform.manage"],
  [ROUTES.PLATFORM_DIRECTORY]: ["platform.manage"],
  [ROUTES.PLATFORM_FINANCE]: ["platform.manage"],
  [ROUTES.PLATFORM_INTEGRATIONS]: ["platform.manage"],
  [ROUTES.PLATFORM_SUPPORT]: ["platform.manage"],
  [ROUTES.PLATFORM_SECURITY]: ["platform.manage"],
  [ROUTES.PLATFORM_OPERATIONS]: ["platform.manage"],
  [ROUTES.PLATFORM_SETTINGS]: ["platform.manage"],
  [ROUTES.OWNER_DASHBOARD]: ["reports.sales.read", "outlet.read"],
  [ROUTES.MANAGER_DASHBOARD]: ["floor.view", "drawer.view", "reports.sales.read", "outlet.read"],
  [ROUTES.CASHIER_POS]: ["outlet.read", ...counterSalePermissions],
  [ROUTES.KITCHEN_DISPLAY]: ["outlet.read", "station.view", "ticket.view"],
  [ROUTES.WAITER_DASHBOARD]: ["outlet.read", "floor.view"],
  [ROUTES.OUTLETS]: ["outlet.read"],
  [ROUTES.CUSTOMERS]: ["order.create"],
  [ROUTES.ACCOUNT_SECURITY]: [],
  [ROUTES.REPORTS]: ["reports.sales.read"],
  [ROUTES.AUDIT]: ["audit.read"],
};

export function canOpenWorkspacePath(session: Session, pathname: string): boolean {
  if (!pathname.startsWith("/") || pathname.startsWith("//") || pathname.includes("\\")) return false;
  const normalized = pathname.replace(/\/+$/, "");
  const path = normalized.toLowerCase();
  if (path === ROUTES.SUBSCRIPTION) return session.roleSlug === "role-owner";
  if (path === ROUTES.STAFF) return hasAnyPermission(session, ["roles.view", "staff.view"]);
  if (path === ROUTES.MANAGER_DASHBOARD && !["role-owner", "role-shift-manager"].includes(session.roleSlug)) return false;
  const required = Object.hasOwn(workspacePermissions, path) ? workspacePermissions[path] : undefined;
  if (required) return required.every((permission) => hasPermission(session, permission));
  const outlet = matchPath("/outlets/:outletSlug/:mode?", normalized);
  if (!outlet?.params.outletSlug || !session.outletSlugs.includes(outlet.params.outletSlug) ||
    !hasPermission(session, "outlet.read")) return false;
  const { mode } = outlet.params;
  return !mode || outletWorkspaceModes.some((workspace) => workspace === mode.toLowerCase() && canOpenOutletWorkspace(session, workspace));
}

export function defaultRouteForSession(session: Session): string {
  const outlet = session.outletSlugs[0];
  const preferred: Record<string, string> = {
    "role-owner": ROUTES.OWNER_DASHBOARD,
    "role-outlet-admin": ROUTES.OWNER_DASHBOARD,
    "role-shift-manager": ROUTES.MANAGER_DASHBOARD,
    "role-cashier": ROUTES.CASHIER_POS,
    "role-kitchen": ROUTES.KITCHEN_DISPLAY,
    "role-expeditor": outlet ? `/outlets/${outlet}/expo` : ROUTES.KITCHEN_DISPLAY,
    "role-server": ROUTES.WAITER_DASHBOARD,
    "role-stock-clerk": outlet ? `/outlets/${outlet}/inventory` : ROUTES.OUTLETS,
    "role-finance": ROUTES.REPORTS,
  };
  const candidates = [ROUTES.PLATFORM_ADMIN_DASHBOARD, preferred[session.roleSlug],
    ROUTES.OWNER_DASHBOARD, ROUTES.CASHIER_POS, ROUTES.WAITER_DASHBOARD, ROUTES.KITCHEN_DISPLAY,
    ROUTES.REPORTS, ROUTES.OUTLETS, ROUTES.STAFF, ROUTES.AUDIT];
  return candidates.find((path) => path && canOpenWorkspacePath(session, path)) ?? ROUTES.UNAUTHORIZED;
}
