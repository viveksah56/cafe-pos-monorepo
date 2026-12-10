import { ExternalLayout } from "@/components/common/external-layout";
import { lazy,Suspense,useState } from "react";
import {
BrowserRouter,
Link,
Navigate,
Route,
Routes,
useLocation,
useOutletContext,
useParams,
} from "react-router-dom";
import { Home,Search,Store } from "lucide-react";
import type { WorkspaceContext } from "@/app/layouts/layout-shared";
import { TenantLayout } from "@/app/layouts/tenant-layout";
import { PermissionRoute } from "@/app/router/permission-route";
import { UnauthorizedPage } from "@/features/auth/pages/unauthorized-page";
import {
GateLoadingScreen,
ProtectedRoute,
SessionConnectionError,
} from "@/app/router/protected-route";
import { ROUTES } from "@/app/router/routes";
import { canOpenWorkspacePath,defaultRouteForSession } from "./workspace-access";
import { canOpenOutletWorkspace,outletNavigation,outletWorkspaceModes,type OutletWorkspaceMode } from "./outlet-navigation";
import { ErrorState } from "@/components/common/error-state";
import { SurfacePanel, SurfacePanelBody, SurfacePanelHeader } from "@/components/common/surface-panel";
import { PageHeader } from "@/components/common/page-header";
import { Card,CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb,BreadcrumbItem,BreadcrumbLink,BreadcrumbList,BreadcrumbPage,BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/features/auth/hooks/use-session";
import { type Session } from "@/features/auth/types/session.types";
import { BusinessBrandingPanel } from "@/features/tenants/components/business-branding-panel";
import { CreateOutletButton } from "@/features/outlets/components/outlet-management";
import { useOutlet,useOutlets } from "@/features/outlets/hooks/use-outlets";
import {
PERMISSIONS,
hasPermission,
} from "@/lib/permissions";

const SignIn = lazy(async () => ({
  default: (await import("@/features/auth/pages/sign-in")).SignIn,
}));
const CustomerCheckoutPage = lazy(async () => ({
  default: (await import("@/features/payments/pages/customer-checkout-page")).CustomerCheckoutPage,
}));
const OutletTable = lazy(async () => ({
  default: (await import("@/features/outlets/components/outlet-table")).OutletTable,
}));
const CounterPage = lazy(async () => ({
  default: (await import("@/features/pos/pages/counter-page")).CounterPage,
}));
const PrepPage = lazy(async () => ({
  default: (await import("@/features/kitchen/pages/prep-page")).PrepPage,
}));
const MenuPage = lazy(async () => ({
  default: (await import("@/features/catalog/pages/menu-page")).MenuPage,
}));
const FloorPage = lazy(async () => ({
  default: (await import("@/features/tables/pages/floor-page")).FloorPage,
}));
const InventoryPage = lazy(async () => ({
  default: (await import("@/features/inventory/pages/inventory-page")).InventoryPage,
}));
const DaybookPage = lazy(async () => ({ default: (await import("@/features/cash-register/pages/daybook-page")).DaybookPage }));
const HistoryPage = lazy(async () => ({
  default: (await import("@/features/reports/pages/finance-page")).HistoryPage,
}));
const SalesReportPage = lazy(async () => ({
  default: (await import("@/features/reports/pages/finance-page")).SalesReportPage,
}));
const AuditPage = lazy(async () => ({
  default: (await import("@/features/audit/pages/audit-page")).AuditPage,
}));
const GuestMenuPage = lazy(async () => ({
  default: (await import("@/features/guest-ordering/pages/guest-page")).GuestMenuPage,
}));
const GuestTrackingPage = lazy(async () => ({
  default: (await import("@/features/guest-ordering/pages/guest-page")).GuestTrackingPage,
}));
const PurchasingPage = lazy(async () => ({
  default: (await import("@/features/procurement/pages/procurement-page")).PurchasingPage,
}));
const TransfersPage = lazy(async () => ({
  default: (await import("@/features/procurement/pages/procurement-page")).TransfersPage,
}));
const FulfillmentPage = lazy(async () => ({
  default: (await import("@/features/orders/pages/fulfillment-page")).FulfillmentPage,
}));
const DeliveryPage = lazy(async () => ({
  default: (await import("@/features/delivery/pages/delivery-page")).DeliveryPage,
}));
const CustomersPage = lazy(async () => ({
  default: (await import("@/features/customers/pages/customers-page")).CustomersPage,
}));
const AccountSecurityPage = lazy(async () => ({
  default: (await import("@/features/auth/pages/account-security-page")).AccountSecurityPage,
}));
const EquipmentPage = lazy(async () => ({
  default: (await import("@/features/equipment/pages/equipment-page")).EquipmentPage,
}));
const ExpoPage = lazy(async () => ({
  default: (await import("@/features/kitchen/pages/expo-page")).ExpoPage,
}));
const GatewaySettingsPanel = lazy(async () => ({
  default: (await import("@/features/payments/components/gateways/gateways-panel")).GatewaySettingsPanel,
}));
const BillingPage = lazy(async () => ({
  default: (await import("@/features/billing/pages/billing-page")).BillingPage,
}));
const FiscalPage = lazy(async () => ({
  default: (await import("@/features/billing/pages/fiscal-page")).FiscalPage,
}));
const PaymentReviewPage = lazy(async () => ({
  default: (await import("@/features/payments/pages/payment-review-page")).PaymentReviewPage,
}));
const SettlementsPage = lazy(async () => ({
  default: (await import("@/features/payments/pages/settlements-page")).SettlementsPage,
}));
const StaffPage = lazy(async () => ({
  default: (await import("@/features/staff/pages/staff-page")).StaffPage,
}));
const RedeemStaff = lazy(async () => ({
  default: (await import("@/features/staff/pages/redeem-staff")).RedeemStaff,
}));
const OutletSummaryPage = lazy(async () => ({
  default: (await import("@/features/reports/pages/outlet-summary-page"))
    .OutletSummaryPage,
}));

const PricingPage = lazy(async () => ({
  default: (await import("@/features/subscriptions/pages/pricing-page")).PricingPage,
}));
const SubscriptionPage = lazy(async () => ({
  default: (await import("@/features/subscriptions/pages/subscription-page")).SubscriptionPage,
}));
const SubscriptionAdminPage = lazy(async () => ({
  default: (await import("@/features/platform/pages/subscription-admin-page")).SubscriptionAdminPage,
}));
const PlatformBusinessesPage = lazy(async () => ({
  default: (await import("@/features/platform/pages/platform-businesses-page")).PlatformBusinessesPage,
}));
const PlatformDirectoryPage = lazy(async () => ({
  default: (await import("@/features/platform/pages/platform-directory-page")).PlatformDirectoryPage,
}));
const PlatformFinancePage = lazy(async () => ({
  default: (await import("@/features/platform/pages/platform-finance-page")).PlatformFinancePage,
}));
const PlatformIntegrationsPage = lazy(async () => ({
  default: (await import("@/features/platform/pages/platform-integrations-page")).PlatformIntegrationsPage,
}));
const PlatformSupportPage = lazy(async () => ({
  default: (await import("@/features/platform/pages/platform-support-page")).PlatformSupportPage,
}));
const PlatformSecurityPage = lazy(async () => ({
  default: (await import("@/features/platform/pages/platform-security-page")).PlatformSecurityPage,
}));
const PlatformOperationsPage = lazy(async () => ({
  default: (await import("@/features/platform/pages/platform-operations-page")).PlatformOperationsPage,
}));
const PlatformSettingsPage = lazy(async () => ({
  default: (await import("@/features/platform/pages/platform-settings-page")).PlatformSettingsPage,
}));

function SubscriptionRoute({ platform = false }: { platform?: boolean }) {
  const { session } = useOutletContext<WorkspaceContext>();
  return <Suspense fallback={<RouteLoading />}>
    {platform ? <SubscriptionAdminPage session={session} /> : <SubscriptionPage session={session} />}
  </Suspense>;
}

const PlatformAdminDashboardPage = lazy(async () => ({
  default: (await import("@/features/platform/pages/platform-admin-dashboard"))
    .PlatformAdminDashboardPage,
}));
const OwnerDashboardPage = lazy(async () => ({
  default: (await import("@/features/dashboards/pages/owner-dashboard"))
    .OwnerDashboardPage,
}));
const ManagerDashboardPage = lazy(async () => ({
  default: (await import("@/features/dashboards/pages/manager-dashboard"))
    .ManagerDashboardPage,
}));
const CashierPosPage = lazy(async () => ({
  default: (await import("@/features/pos/pages/cashier-pos-page"))
    .CashierPosPage,
}));
const KitchenDisplayPage = lazy(async () => ({
  default: (await import("@/features/kitchen/pages/kitchen-display-page"))
    .KitchenDisplayPage,
}));
const WaiterDashboardPage = lazy(async () => ({
  default: (await import("@/features/tables/pages/waiter-dashboard-page"))
    .WaiterDashboardPage,
}));

const outletPages = {
  pos: CounterPage, floor: FloorPage, prep: PrepPage, expo: ExpoPage, fulfillment: FulfillmentPage, delivery: DeliveryPage,
  menu: MenuPage, inventory: InventoryPage, purchasing: PurchasingPage, transfers: TransfersPage,
  equipment: EquipmentPage, billing: BillingPage, daybook: DaybookPage, history: HistoryPage, reports: SalesReportPage,
  "payment-reviews": PaymentReviewPage, settlements: SettlementsPage, fiscal: FiscalPage,
} satisfies Record<OutletWorkspaceMode, typeof CounterPage>;

function RouteLoading() {
  return (
    <div className="grid min-h-32 place-items-center">
      <Skeleton className="h-8 w-32" />
    </div>
  );
}

function SignInGate() {
  const session = useSession();
  const { state } = useLocation();
  const returnState = state as { from?: unknown; returnSearch?: unknown } | null;
  const from = returnState?.from;
  const search = returnState?.returnSearch;
  if (session.isPending) return <GateLoadingScreen />;
  if (session.isError) return <SessionConnectionError retry={() => void session.refetch()} />;
  if (session.data) {
    const destination = typeof from === "string" && canOpenWorkspacePath(session.data, from)
      ? { pathname: from, search: typeof search === "string" && search.startsWith("?") ? search : "" }
      : defaultRouteForSession(session.data);
    return <Navigate to={destination} replace />;
  }
  return (
    <Suspense fallback={<GateLoadingScreen />}>
      <SignIn />
    </Suspense>
  );
}

function RoleHomeRedirect() {
  const session = useOutletContext<Session>();
  return <Navigate to={defaultRouteForSession(session)} replace />;
}

function OutletsPage() {
  const { session } = useOutletContext<WorkspaceContext>();
  const [search, setSearch] = useState("");
  const outlets = useOutlets(session, true);
  const allOutlets = outlets.data?.pages.flatMap((page) => page.data) ?? [];
  const query = search.trim().toLowerCase();
  const filtered = allOutlets.filter((outlet) => [outlet.name, outlet.slug, outlet.timeZone].some((value) => value.toLowerCase().includes(query)));

  return <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
    <Breadcrumb aria-label="Breadcrumb" className="w-fit rounded-lg border border-border/60 bg-card/60 px-3 py-1.5">
      <BreadcrumbList className="text-xs">
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link to={ROUTES.ROOT} className="inline-flex items-center gap-1.5" />}>
            <Home className="size-3.5" aria-hidden="true" />
            <span>Dashboard</span>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage className="font-medium">Outlets</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
    <PageHeader title="Outlets" subtitle="Choose a location to open its workspace." icon={<Store aria-hidden />}
      actions={hasPermission(session, PERMISSIONS.OUTLET_CREATE) ? <CreateOutletButton session={session} /> : undefined} />
    <BusinessBrandingPanel session={session} />
    <SurfacePanel aria-label="Outlet directory">
      <SurfacePanelHeader
        title="Outlet directory"
        badge={<Badge variant="secondary">{allOutlets.length}</Badge>}
        actions={
          <label className="relative block w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">Search outlets</span>
            <Input type="search" className="h-9 pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search outlets" />
          </label>
        }
      />
      {outlets.isPending ? <SurfacePanelBody><RouteLoading /></SurfacePanelBody> : outlets.isError && !outlets.data ? (
        <SurfacePanelBody>
          <ErrorState title="Could not load outlets" message="Could not load your outlets." onRetry={() => void outlets.refetch()} />
        </SurfacePanelBody>
      ) : <Suspense fallback={<RouteLoading />}><OutletTable outlets={filtered} session={session} /></Suspense>}
      {outlets.hasNextPage && <div className="flex flex-wrap items-center gap-3 border-t border-border/70 p-4">
        {outlets.isFetchNextPageError && <p role="alert" className="text-sm text-destructive">Could not load the next page.</p>}
        <Button type="button" variant="outline" size="sm" disabled={outlets.isFetchingNextPage} onClick={() => void outlets.fetchNextPage()}>
          {outlets.isFetchingNextPage ? "Loading…" : "Load more outlets"}
        </Button>
      </div>}
    </SurfacePanel>
  </div>;
}

function OutletBreadcrumb({ slug, name, group, current }: { slug: string; name: string; group?: string; current?: string }) {
  return (
    <Breadcrumb aria-label="Outlet location" className="w-fit rounded-lg border border-border/60 bg-card/60 px-3 py-1.5">
      <BreadcrumbList className="text-xs">
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link to={ROUTES.ROOT} className="inline-flex items-center gap-1.5" />}>
            <Home className="size-3.5" aria-hidden="true" />
            <span>Dashboard</span>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link to={ROUTES.OUTLETS} />}>Outlets</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          {current ? (
            <BreadcrumbLink render={<Link to={"/outlets/" + slug} />}>{name}</BreadcrumbLink>
          ) : (
            <BreadcrumbPage className="font-medium">{name}</BreadcrumbPage>
          )}
        </BreadcrumbItem>
        {group && current && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <span className="text-muted-foreground/80">{group}</span>
            </BreadcrumbItem>
          </>
        )}
        {current && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium">{current}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function OutletRoute() {
  const { outletSlug = "" } = useParams();
  const { session } = useOutletContext<WorkspaceContext>();
  const allowed = session.outletSlugs.includes(outletSlug) && hasPermission(session, PERMISSIONS.OUTLET_READ);
  const detail = useOutlet(session, allowed ? outletSlug : "");
  const outlet = detail.data;
  const workspaces = outletWorkspaceModes.filter((mode) => canOpenOutletWorkspace(session, mode));

  return <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
    {!allowed || outlet === null ? <PageHeader title="Outlet unavailable" /> : detail.isPending ? <RouteLoading /> : detail.isError || !outlet ? (
      <div role="alert" className="grid justify-items-start gap-2">
        <PageHeader title="Could not load the outlet" />
        <Button type="button" variant="outline" onClick={() => void detail.refetch()}>Retry</Button>
      </div>
    ) : <>
      <OutletBreadcrumb slug={outletSlug} name={outlet.name} />
      <PageHeader title={outlet.name} kicker={outlet.businessDate} icon={<Store aria-hidden />}
        actions={<Badge variant="outline">{outlet.currency} · {outlet.timeZone}</Badge>} />
      {["Service", "Stock and setup", "Finance"].map((group) => {
        const entries = workspaces.filter((mode) => outletNavigation[mode].group === group);
        return entries.length > 0 && <section key={group} className="grid min-w-0 gap-2" aria-label={group}>
          <h2 className="font-display text-lg font-semibold">{group}</h2>
          <div className="grid min-w-0 gap-2 @sm:grid-cols-2 @3xl:grid-cols-3">
            {entries.map((mode) => {
              const { Icon, label } = outletNavigation[mode];
              return <Card key={mode} size="sm" className="py-0">
                <CardContent className="px-0">
                  <Link to={mode} className="flex min-h-14 items-center gap-3 px-4 text-sm font-semibold transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:-outline-offset-2">
                    <Icon className="size-4 shrink-0 text-primary" aria-hidden /><span className="wrap-break-word">{label}</span>
                  </Link>
                </CardContent>
              </Card>;
            })}
          </div>
        </section>;
      })}
      {hasPermission(session, PERMISSIONS.OUTLET_SETTINGS_VIEW) && <Card size="sm">
        <CardContent className="grid gap-3">
          <h2 className="font-display text-lg font-semibold">Outlet settings</h2>
          <dl className="settings-grid">
            <div><dt>Outlet slug</dt><dd className="break-all">{outlet.slug}</dd></div>
            <div><dt>Time zone</dt><dd>{outlet.timeZone}</dd></div>
            <div><dt>Currency</dt><dd>{outlet.currency}</dd></div>
            <div><dt>Tax</dt><dd>{outlet.taxEnabled ? outlet.taxLabel + " " + (outlet.taxRateBps / 100) + "%" : "Disabled"}</dd></div>
          </dl>
        </CardContent>
      </Card>}
      {hasPermission(session, PERMISSIONS.OUTLET_SETTINGS_VIEW) &&
        <Suspense fallback={<RouteLoading />}><GatewaySettingsPanel session={session} outlet={outletSlug} /></Suspense>}
    </>}
  </div>;
}

function OutletWorkspace({ mode }: { mode: OutletWorkspaceMode }) {
  const { outletSlug = "" } = useParams();
  const { session } = useOutletContext<WorkspaceContext>();
  const Page = outletPages[mode];
  const { Icon, label, group } = outletNavigation[mode];
  const allowed = session.outletSlugs.includes(outletSlug) && canOpenOutletWorkspace(session, mode);
  const detail = useOutlet(session, allowed ? outletSlug : "");

  return <div id="main-content" tabIndex={-1} className="workspace-content page-flow">
    {!allowed || detail.data === null ? <PageHeader title="Outlet workspace unavailable" /> :
      detail.isPending ? <RouteLoading /> :
      detail.isError ? <div role="alert" className="grid justify-items-start gap-2">
        <PageHeader title="Could not load the outlet" />
        <Button type="button" variant="outline" onClick={() => void detail.refetch()}>Retry</Button>
      </div> : <>
        <OutletBreadcrumb slug={outletSlug} name={detail.data.name} group={group} current={label} />
        <PageHeader title={label} kicker={detail.data.businessDate} icon={<Icon aria-hidden />} />
        <Suspense fallback={<RouteLoading />}><Page key={session.userSlug + ":" + outletSlug} session={session} outlet={outletSlug} /></Suspense>
      </>}
  </div>;
}

function StaffRoute() {
  const { session } = useOutletContext<WorkspaceContext>();
  return <StaffPage session={session} />;
}

function ReportsRoute() {
  const { session } = useOutletContext<WorkspaceContext>();
  return <OutletSummaryPage session={session} />;
}

function AuditRoute() {
  const { session } = useOutletContext<WorkspaceContext>();
  return <AuditPage session={session} />;
}

function PaymentReturnRoute() {
  const { search, hash } = useLocation();
  if (search || hash) return <Navigate to={ROUTES.PAYMENT_RETURN} replace />;
  return <ExternalLayout className="content-center" showThemeToggle>
    <PageHeader title="Payment return" subtitle="Return to the counter to finalize your receipt." />
    <Card className="border-border/80 shadow-xs"><CardContent className="p-5 text-sm leading-relaxed text-muted-foreground">
      Ask the cashier to verify the payment in Billing before issuing the receipt.
    </CardContent></Card>
  </ExternalLayout>;
}

function CustomersRoute() {
  const { session } = useOutletContext<WorkspaceContext>();
  return <Suspense fallback={<RouteLoading />}><CustomersPage session={session} /></Suspense>;
}

function AccountSecurityRoute() {
  return <Suspense fallback={<RouteLoading />}><AccountSecurityPage /></Suspense>;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path={ROUTES.PRICING} element={<Suspense fallback={<GateLoadingScreen />}><PricingPage /></Suspense>} />
        <Route path={ROUTES.CUSTOMER_CHECKOUT} element={
          <Suspense fallback={<GateLoadingScreen />}><CustomerCheckoutPage /></Suspense>
        } />
        <Route path={ROUTES.PAYMENT_RETURN} element={<PaymentReturnRoute />} />
        <Route
          path={ROUTES.GUEST_MENU}
          element={
            <Suspense fallback={<RouteLoading />}>
              <GuestMenuPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.GUEST_TRACK}
          element={
            <Suspense fallback={<RouteLoading />}>
              <GuestTrackingPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.ACCEPT_INVITATION}
          element={
            <Suspense fallback={<GateLoadingScreen />}>
              <RedeemStaff key="invite" invitation />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.RESET_PASSWORD}
          element={
            <Suspense fallback={<GateLoadingScreen />}>
              <RedeemStaff key="reset" invitation={false} />
            </Suspense>
          }
        />
        <Route path={ROUTES.SIGN_IN} element={<SignInGate />} />

        <Route element={<ProtectedRoute />}>
          <Route path={ROUTES.ROOT} element={<RoleHomeRedirect />} />
          <Route element={<TenantLayout />}>
            <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />
            <Route element={<PermissionRoute />}>
              <Route path={ROUTES.SUBSCRIPTION} element={<SubscriptionRoute />} />
              <Route path={ROUTES.PLATFORM_SUBSCRIPTIONS} element={<SubscriptionRoute platform />} />
              <Route path="/platform-admin/subscription" element={<Navigate to={ROUTES.PLATFORM_SUBSCRIPTIONS} replace />} />
              <Route path={ROUTES.PLATFORM_ADMIN_DASHBOARD} element={<PlatformAdminDashboardPage />} />
              <Route path={ROUTES.PLATFORM_BUSINESSES} element={<PlatformBusinessesPage />} />
              <Route path={ROUTES.PLATFORM_DIRECTORY} element={<PlatformDirectoryPage />} />
              <Route path={ROUTES.PLATFORM_FINANCE} element={<PlatformFinancePage />} />
              <Route path={ROUTES.PLATFORM_INTEGRATIONS} element={<PlatformIntegrationsPage />} />
              <Route path={ROUTES.PLATFORM_SUPPORT} element={<PlatformSupportPage />} />
              <Route path={ROUTES.PLATFORM_SECURITY} element={<PlatformSecurityPage />} />
              <Route path={ROUTES.PLATFORM_OPERATIONS} element={<PlatformOperationsPage />} />
              <Route path={ROUTES.PLATFORM_SETTINGS} element={<PlatformSettingsPage />} />
              <Route path={ROUTES.OWNER_DASHBOARD} element={<OwnerDashboardPage />} />
              <Route path={ROUTES.MANAGER_DASHBOARD} element={<ManagerDashboardPage />} />
              <Route path={ROUTES.CASHIER_POS} element={<CashierPosPage />} />
              <Route path={ROUTES.KITCHEN_DISPLAY} element={<KitchenDisplayPage />} />
              <Route path={ROUTES.WAITER_DASHBOARD} element={<WaiterDashboardPage />} />
              <Route path={ROUTES.OUTLETS} element={<OutletsPage />} />
              <Route path={ROUTES.CUSTOMERS} element={<CustomersRoute />} />
              <Route path={ROUTES.ACCOUNT_SECURITY} element={<AccountSecurityRoute />} />
              <Route path="/outlets/:outletSlug" element={<OutletRoute />} />
              {outletWorkspaceModes.map((mode) => (
                <Route key={mode} path={`/outlets/:outletSlug/${mode}`} element={<OutletWorkspace mode={mode} />} />
              ))}
              <Route path={ROUTES.STAFF} element={<StaffRoute />} />
              <Route path={ROUTES.REPORTS} element={<ReportsRoute />} />
              <Route path={ROUTES.AUDIT} element={<AuditRoute />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to={ROUTES.ROOT} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
