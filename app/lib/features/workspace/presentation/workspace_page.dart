import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_theme.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/account/presentation/account_page.dart';
import 'package:cafepos_mobile/features/connection/presentation/connection_page.dart';
import 'package:cafepos_mobile/features/staff/presentation/staff_page.dart';

import 'package:cafepos_mobile/features/reports/presentation/mobile_sales_pages.dart';

import 'package:cafepos_mobile/features/audit/presentation/audit_page.dart';
import 'package:cafepos_mobile/features/outlets/presentation/outlets_page.dart';
import 'package:cafepos_mobile/features/workspace/navigation/outlet_modules.dart';
import 'package:cafepos_mobile/features/platform/presentation/platform_page.dart';
import 'package:cafepos_mobile/features/reports/presentation/shift_summary.dart';

class WorkspacePage extends StatefulWidget {
  const WorkspacePage({super.key, required this.api, required this.session});
  final CafeApi api;
  final StaffSession session;

  @override
  State<WorkspacePage> createState() => _WorkspacePageState();
}

class _WorkspacePageState extends State<WorkspacePage> {
  int _selected = 0;
  final _visited = {0};

  void _select(int index) => setState(() {
    _selected = index;
    _visited.add(index);
  });

  @override
  Widget build(BuildContext context) {
    final session = widget.session;
    final hasOutlets = session.can('outlet.read');
    final destinations = [
      const (
        label: 'Home',
        icon: Icons.space_dashboard_outlined,
        selected: Icons.space_dashboard_rounded,
      ),
      if (hasOutlets)
        const (
          label: 'Outlets',
          icon: Icons.storefront_outlined,
          selected: Icons.storefront_rounded,
        ),
      const (
        label: 'Account',
        icon: Icons.person_outline_rounded,
        selected: Icons.person_rounded,
      ),
    ];
    final pages = IndexedStack(
      index: _selected,
      children: [
        _Home(
          api: widget.api,
          session: session,
          showOutlets: hasOutlets ? () => _select(1) : null,
          showAccount: () => _select(destinations.length - 1),
        ),
        if (hasOutlets)
          _visited.contains(1)
              ? OutletsPage(api: widget.api)
              : const SizedBox.shrink(),
        _visited.contains(destinations.length - 1)
            ? AccountPage(api: widget.api, session: session)
            : const SizedBox.shrink(),
      ],
    );

    return LayoutBuilder(
      builder: (context, constraints) {
        final wide = constraints.maxWidth >= 720;
        return Scaffold(
          appBar: AppBar(
            title: const CafeBrand(),
            actions: [
              if (widget.api.enableDiagnostics)
                Padding(
                  padding: const EdgeInsets.only(right: 14),
                  child: IconButton(
                    tooltip: 'Check connection',
                    icon: const Icon(Icons.wifi_tethering_rounded),
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => ConnectionPage(api: widget.api),
                      ),
                    ),
                  ),
                ),
            ],
          ),
          body: wide
              ? Row(
                  children: [
                    NavigationRail(
                      labelType: NavigationRailLabelType.all,
                      selectedIndex: _selected,
                      onDestinationSelected: _select,
                      destinations: destinations
                          .map(
                            (item) => NavigationRailDestination(
                              icon: Icon(item.icon),
                              selectedIcon: Icon(item.selected),
                              label: Text(item.label),
                            ),
                          )
                          .toList(),
                    ),
                    const VerticalDivider(width: 1),
                    Expanded(child: pages),
                  ],
                )
              : pages,
          bottomNavigationBar: wide
              ? null
              : NavigationBar(
                  selectedIndex: _selected,
                  onDestinationSelected: _select,
                  destinations: destinations
                      .map(
                        (item) => NavigationDestination(
                          icon: Icon(item.icon),
                          selectedIcon: Icon(item.selected),
                          label: item.label,
                        ),
                      )
                      .toList(),
                ),
        );
      },
    );
  }
}

class _Home extends StatelessWidget {
  const _Home({
    required this.api,
    required this.session,
    required this.showAccount,
    this.showOutlets,
  });
  final CafeApi api;
  final StaffSession session;
  final VoidCallback showAccount;
  final VoidCallback? showOutlets;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final canReviewStaff =
        session.can('staff.view') || session.can('roles.view');
    final activeOutlet = session.outletSlugs.firstOrNull;
    final quick = switch (session.roleSlug) {
      'role-cashier' => [
        OutletModule.counter,
        OutletModule.floor,
        OutletModule.billing,
        OutletModule.daybook,
      ],
      'role-server' => [OutletModule.floor, OutletModule.billing],
      'role-kitchen' => [OutletModule.prep],
      'role-expeditor' => [
        OutletModule.handoff,
        OutletModule.prep,
        OutletModule.scheduled,
      ],
      'role-stock-clerk' => [
        OutletModule.inventory,
        OutletModule.purchasing,
        OutletModule.transfers,
      ],
      'role-finance' => [
        OutletModule.daybook,
        OutletModule.settlements,
        OutletModule.paymentReview,
        OutletModule.fiscal,
      ],
      'role-shift-manager' => [
        OutletModule.daybook,
        OutletModule.floor,
        OutletModule.handoff,
      ],
      'role-outlet-admin' => [
        OutletModule.floor,
        OutletModule.menu,
        OutletModule.equipment,
      ],
      _ => [OutletModule.billing, OutletModule.daybook, OutletModule.floor],
    };
    final modules = activeOutlet == null
        ? const <OutletModule>[]
        : quick
              .where((module) => module.allows(session, activeOutlet))
              .toList();
    final canSeeSummary =
        activeOutlet != null &&
        session.can('outlet.read') &&
        [
          'reports.sales.read',
          'drawer.view',
          'bill.view',
          'floor.view',
          'ticket.view',
          'stock.view',
        ].any(session.can);
    final count = session.outletSlugs.length;
    return ScreenList(
      children: [
        SurfacePanel(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Chip(
                avatar: Icon(
                  Icons.badge_outlined,
                  size: 17,
                  color: theme.colorScheme.onSecondaryContainer,
                ),
                label: Text(session.roleName),
                labelStyle: TextStyle(
                  color: theme.colorScheme.onSecondaryContainer,
                ),
                backgroundColor: theme.colorScheme.secondaryContainer,
                side: BorderSide.none,
              ),
              Text('Shift workspace', style: theme.textTheme.headlineMedium),
              Text(
                session.displayName,
                style: TextStyle(color: theme.colorScheme.onSurfaceVariant),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        if (session.can('platform.manage'))
          CafeActionTile(
            icon: Icons.admin_panel_settings_outlined,
            title: 'Platform overview',
            subtitle: 'Business status, outlet activity and collections',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                settings: const RouteSettings(name: '/platform/overview'),
                builder: (_) => PlatformPage(api: api, session: session),
              ),
            ),
          ),
        if (modules.isNotEmpty) ...[
          Text('Shift shortcuts', style: theme.textTheme.titleLarge),
          const SizedBox(height: 8),
          SurfacePanel(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                for (final module in modules)
                  CafeActionTile(
                    icon: module.icon,
                    title: module.title,
                    subtitle: module.subtitle,
                    onTap: () =>
                        module.open(context, api, session, activeOutlet!),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 16),
        ],
        if (canSeeSummary) ...[
          ShiftSummary(
            key: ValueKey(activeOutlet),
            api: api,
            session: session,
            outlet: activeOutlet,
          ),
          const SizedBox(height: 16),
        ],
        if (session.can('reports.sales.read'))
          CafeActionTile(
            icon: Icons.bar_chart_outlined,
            title: 'Outlet summary',
            subtitle: 'Compare your authorized outlets',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => MobileSalesPage(api: api, session: session),
              ),
            ),
          ),
        if (showOutlets != null)
          DecoratedBox(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              gradient: const LinearGradient(
                colors: [coffee, Color(0xff653820)],
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.storefront_rounded, color: cream),
                  const SizedBox(height: 15),
                  Text(
                    '$count assigned ${count == 1 ? 'outlet' : 'outlets'}',
                    style: theme.textTheme.headlineSmall?.copyWith(
                      color: cream,
                    ),
                  ),
                  const SizedBox(height: 12),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: cream,
                      foregroundColor: coffee,
                    ),
                    onPressed: showOutlets,
                    icon: const Icon(Icons.arrow_forward_rounded),
                    label: const Text('Browse outlets'),
                  ),
                ],
              ),
            ),
          ),
        if (showOutlets != null) const SizedBox(height: 18),
        SurfacePanel(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (canReviewStaff) ...[
                CafeActionTile(
                  icon: Icons.groups_outlined,
                  title: 'Staff access',
                  subtitle: 'Review the staff and roles you can see',
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => StaffPage(api: api, session: session),
                    ),
                  ),
                ),
                const Divider(height: 1, indent: 16, endIndent: 16),
              ],
              if (session.can('audit.read')) ...[
                CafeActionTile(
                  icon: Icons.verified_user_outlined,
                  title: 'Audit log',
                  subtitle: 'Review role-privileged actions and device logs',
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => AuditPage(api: api),
                    ),
                  ),
                ),
                const Divider(height: 1, indent: 16, endIndent: 16),
              ],
              CafeActionTile(
                icon: Icons.manage_accounts_outlined,
                title: 'Account settings',
                subtitle: 'Review your role, password and sessions',
                onTap: showAccount,
              ),
            ],
          ),
        ),
      ],
    );
  }
}
