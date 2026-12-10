import { SubscriptionAccessBanner } from "@/features/subscriptions/components/entitlement-controls";
import { Suspense } from "react";
import { Outlet,useOutletContext } from "react-router-dom";
import { AppBreadcrumb } from "@/components/common/app-breadcrumb";
import { WorkspaceSidebar } from "@/components/sidebar/workspace-sidebar";
import { SidebarInset,SidebarProvider } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import type { Session } from "@/features/auth/types/session.types";
import { useServiceStatusLabel,WorkspaceTopBar,type WorkspaceContext } from "./layout-shared";

export function TenantLayout({ platform = false }: { platform?: boolean }) {
  const session = useOutletContext<Session>();
  const { label: serviceStatus } = useServiceStatusLabel();
  const sidebarOpen = !document.cookie.split(/;\s*/).includes("sidebar_state=false");
  const isPlatformWorkspace = platform || session.permissions.includes("platform.manage");

  return <SidebarProvider defaultOpen={sidebarOpen}>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <WorkspaceSidebar session={session} platform={isPlatformWorkspace} />
    <SidebarInset className="min-w-0">
      <WorkspaceTopBar session={session} serviceStatus={serviceStatus} />
      <SubscriptionAccessBanner session={session} />
      <AppBreadcrumb platform={isPlatformWorkspace} />
      <div className="@container min-w-0">
        <Suspense fallback={<div id="main-content" className="workspace-content page-flow" role="status" aria-label="Loading workspace">
          <Skeleton className="h-20" /><Skeleton className="h-56" />
        </div>}>
          <Outlet context={{ session, serviceStatus } satisfies WorkspaceContext} />
        </Suspense>
      </div>
    </SidebarInset>
  </SidebarProvider>;
}
