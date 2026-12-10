import { useEntitlements } from "@/features/subscriptions/hooks/use-entitlements";
import { useEffect } from "react";
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  ChartColumn,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  Plug,
  Receipt,
  Settings,
  ShieldCheck,
  Store,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { NavLink,useLocation,useMatch } from "react-router-dom";
import {
Sidebar,SidebarContent,SidebarGroup,SidebarGroupLabel,SidebarHeader,
SidebarMenu,SidebarMenuButton,SidebarMenuItem,useSidebar,
} from "@/components/ui/sidebar";
import { outletNavigation,outletWorkspaceModes } from "@/app/router/outlet-navigation";
import { ROUTES } from "@/app/router/routes";
import type { Session } from "@/features/auth/types/session.types";
import { useOutlets } from "@/features/outlets/hooks/use-outlets";
import { canOpenWorkspacePath,defaultRouteForSession } from "@/app/router/workspace-access";
import { usePosStore } from "@/features/pos/state/pos.store";
import { CafeMark } from "@/components/common/cafe-mark";

type Entry = { to: string; label: string; Icon: LucideIcon };

export function WorkspaceSidebar({ session, platform }: { session: Session; platform: boolean }) {
  const { pathname } = useLocation();
  const access = useEntitlements(session).data;
  const showAdvancedReports = access?.features.advanced_reports !== false || session.permissions.includes("reports.export");
  const match = useMatch("/outlets/:outletSlug/*");
  const requested = match?.params.outletSlug;
  const active = usePosStore((store) => store.selectedOutletSlug);
  const select = usePosStore((store) => store.setSelectedOutletSlug);
  const platformWorkspace = platform || session.permissions.includes("platform.manage");
  const visibleOutlet = requested && canOpenWorkspacePath(session, pathname) ? requested : null;
  const slug = visibleOutlet ?? (active && session.outletSlugs.includes(active) ? active : session.outletSlugs[0]);
  const directory = useOutlets(session);
  const current = directory.data?.pages.flatMap(({ data }) => data).find((outlet) => outlet.slug === slug);
  const home = defaultRouteForSession(session);

  useEffect(() => {
    if (visibleOutlet && visibleOutlet !== active) select(visibleOutlet);
  }, [active, select, visibleOutlet]);

  const platformGroups: { label: string; links: Entry[] }[] = platformWorkspace
    ? [
        {
          label: "Overview",
          links: [{ to: ROUTES.PLATFORM_ADMIN_DASHBOARD, label: "Platform overview", Icon: LayoutDashboard }],
        },
        {
          label: "Business Management",
          links: [
            { to: ROUTES.PLATFORM_BUSINESSES, label: "Businesses", Icon: Building2 },
            { to: ROUTES.PLATFORM_DIRECTORY, label: "Outlets, users & devices", Icon: UsersRound },
          ],
        },
        {
          label: "Commercial & Finance",
          links: [
            { to: ROUTES.PLATFORM_SUBSCRIPTIONS, label: "Subscriptions", Icon: CreditCard },
            { to: ROUTES.PLATFORM_FINANCE, label: "Finance & coupons", Icon: Receipt },
          ],
        },
        {
          label: "Support & Integrations",
          links: [
            { to: ROUTES.PLATFORM_SUPPORT, label: "Support & notices", Icon: LifeBuoy },
            { to: ROUTES.PLATFORM_INTEGRATIONS, label: "Integrations", Icon: Plug },
          ],
        },
        {
          label: "Security & Operations",
          links: [
            { to: ROUTES.PLATFORM_SECURITY, label: "Security & admins", Icon: ShieldCheck },
            { to: ROUTES.AUDIT, label: "Audit log", Icon: ShieldCheck },
            { to: ROUTES.PLATFORM_OPERATIONS, label: "System health", Icon: Activity },
            { to: ROUTES.PLATFORM_SETTINGS, label: "Settings & flags", Icon: Settings },
          ],
        },
      ]
    : [];

  const links: Entry[] = platformWorkspace ? [] : [
    { to: home, label: "My dashboard", Icon: LayoutDashboard },
    { to: ROUTES.OWNER_DASHBOARD, label: "Overview", Icon: LayoutDashboard },
    { to: ROUTES.MANAGER_DASHBOARD, label: "Shift overview", Icon: BriefcaseBusiness },
    { to: ROUTES.OUTLETS, label: "Outlets", Icon: Store },
    { to: ROUTES.CUSTOMERS, label: "Customers & loyalty", Icon: UsersRound },
    { to: ROUTES.REPORTS, label: "Outlet summary", Icon: ChartColumn },
    { to: ROUTES.SUBSCRIPTION, label: "Subscription", Icon: CreditCard },
    { to: ROUTES.STAFF, label: "Staff access", Icon: UsersRound },
    { to: ROUTES.AUDIT, label: "Audit log", Icon: ShieldCheck },
    { to: ROUTES.ACCOUNT_SECURITY, label: "Account security", Icon: ShieldCheck },
  ].filter(({ to }, index, entries) => entries.findIndex((entry) => entry.to === to) === index);
  const outletPath = slug ? "/outlets/" + slug : null;
  const outletGroups = ["Service", "Stock and setup", "Finance"].map((label) => ({
    label,
    links: outletPath && !platformWorkspace ? outletWorkspaceModes.flatMap((mode) => {
      const { Icon, label: title, group } = outletNavigation[mode];
      const to = outletPath + "/" + mode;
      return group === label && to !== home && canOpenWorkspacePath(session, to) ? [{ to, label: title, Icon }] : [];
    }) : [],
  }));

  return <Sidebar collapsible="icon" className="workspace-rail">
    <SidebarHeader className="flex-row items-center gap-2.5 border-b border-sidebar-border px-4 py-3.5 group-data-[collapsible=icon]:px-2">
      <CafeMark className="size-9 rounded-[.65rem] group-data-[collapsible=icon]:size-7" />
      <span className="truncate font-display text-[1.0625rem] font-semibold tracking-tight text-sidebar-foreground group-data-[collapsible=icon]:sr-only">Cafe Pos</span>
    </SidebarHeader>
    <SidebarContent className="pt-2">
      <nav aria-label="Workspace" className="grid gap-1">
        {platformWorkspace ? (
          platformGroups.map((group) => (
            <NavigationGroup
              key={group.label}
              label={group.label}
              links={group.links.filter(({ to }) => canOpenWorkspacePath(session, to))}
            />
          ))
        ) : (
          <NavigationGroup label="Workspace" links={links.filter(({ to }) => canOpenWorkspacePath(session, to) && (to !== ROUTES.REPORTS || showAdvancedReports))} />
        )}
        {outletPath && !platformWorkspace && canOpenWorkspacePath(session, outletPath) && <NavigationGroup label={current?.name ?? "Current outlet"} links={[
          { to: outletPath, label: "Outlet details", Icon: Store },
        ]} />}
        {outletGroups.map(({ label, links }) => <NavigationGroup key={label} label={label} links={links} />)}
      </nav>
    </SidebarContent>
  </Sidebar>;
}

function NavigationGroup({ label, links }: { label: string; links: Entry[] }) {
  const { setOpenMobile } = useSidebar();
  if (!links.length) return null;
  return <SidebarGroup>
    <SidebarGroupLabel>{label}</SidebarGroupLabel>
    <SidebarMenu>
      {links.map(({ to, label, Icon }) => <SidebarMenuItem key={to}>
        <SidebarMenuButton render={<NavLink to={to} end />} tooltip={label}
          className="min-h-11 [&[aria-current=page]]:bg-sidebar-accent [&[aria-current=page]]:font-semibold [&[aria-current=page]]:text-sidebar-accent-foreground"
          onClick={() => setOpenMobile(false)}>
          <Icon aria-hidden /><span>{label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>)}
    </SidebarMenu>
  </SidebarGroup>;
}
