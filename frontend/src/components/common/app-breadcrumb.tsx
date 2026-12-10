import { Home } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ROUTES } from "@/app/router/routes";

const WORKSPACE_LABELS: Record<string, { group?: string; label: string }> = {
  "/app/dashboard": { label: "Outlet overview" },
  "/app/manager/dashboard": { group: "Operations", label: "Shift overview" },
  "/app/pos": { group: "Operations", label: "Cash counter" },
  "/kitchen/display": { group: "Operations", label: "Kitchen display" },
  "/waiter/dashboard": { group: "Operations", label: "Waiter workspace" },
  "/app/subscription": { group: "Account", label: "Subscription" },
  "/account/security": { group: "Account", label: "Account security" },
  "/customers": { group: "Operations", label: "Customers & loyalty" },
  "/reports": { group: "Insights", label: "Outlet summary" },
  "/staff": { group: "Team", label: "Staff & roles" },
  "/audit": { group: "Governance", label: "Audit explorer" },
  "/platform-admin/dashboard": { label: "Platform dashboard" },
  "/platform-admin/businesses": { group: "Business Management", label: "Businesses" },
  "/platform-admin/directory": { group: "Business Management", label: "Outlets, users & devices" },
  "/platform-admin/subscriptions": { group: "Subscriptions", label: "Plans & subscriptions" },
  "/platform-admin/finance": { group: "Finance", label: "Revenue, invoices & coupons" },
  "/platform-admin/integrations": { group: "Integrations", label: "Payment & fiscal" },
  "/platform-admin/support": { group: "Support", label: "Tickets & announcements" },
  "/platform-admin/security": { group: "Security", label: "Administrators & events" },
  "/platform-admin/operations": { group: "Operations", label: "System health" },
  "/platform-admin/settings": { group: "Configuration", label: "Settings & feature flags" },
};

export function AppBreadcrumb({ platform = false }: { platform?: boolean }) {
  const { pathname } = useLocation();
  const entry = WORKSPACE_LABELS[pathname];
  if (!entry) return null;

  const homePath = platform ? ROUTES.PLATFORM_ADMIN_DASHBOARD : ROUTES.ROOT;
  const homeLabel = platform ? "Platform Admin" : "Dashboard";
  const isHome = pathname === ROUTES.OWNER_DASHBOARD || pathname === ROUTES.PLATFORM_ADMIN_DASHBOARD;

  return (
    <div className="workspace-content pt-3! pb-0!">
      <Breadcrumb
        aria-label="Workspace breadcrumb"
        className="min-w-0 text-muted-foreground"
      >
        <BreadcrumbList className="text-xs">
          <BreadcrumbItem>
            {isHome ? (
              <BreadcrumbPage className="inline-flex items-center gap-1.5 font-medium">
                <Home className="size-3.5" aria-hidden="true" />
                <span>{entry.label}</span>
              </BreadcrumbPage>
            ) : (
              <BreadcrumbLink render={<Link to={homePath} className="inline-flex items-center gap-1.5" />}>
                <Home className="size-3.5" aria-hidden="true" />
                <span>{homeLabel}</span>
              </BreadcrumbLink>
            )}
          </BreadcrumbItem>
          {!isHome && entry.group && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <span className="text-muted-foreground/80">{entry.group}</span>
              </BreadcrumbItem>
            </>
          )}
          {!isHome && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="font-medium">{entry.label}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
}
