import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/auth/presentation/credential_page.dart';
import 'package:cafepos_mobile/features/connection/presentation/connection_page.dart';
import 'package:cafepos_mobile/features/subscriptions/presentation/subscription_page.dart';

class AccountPage extends StatefulWidget {
  const AccountPage({super.key, required this.api, required this.session});
  final CafeApi api;
  final StaffSession session;

  @override
  State<AccountPage> createState() => _AccountPageState();
}

class _AccountPageState extends State<AccountPage> {
  bool _signingOut = false;

  void _open(Widget page) =>
      Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));

  Future<void> _confirmSignOut({required bool allDevices}) async {
    if (_signingOut) return;
    final confirmation = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        icon: const Icon(Icons.logout_rounded),
        title: Text(
          allDevices ? 'Sign out on all devices?' : 'Sign out of Cafe Pos?',
        ),
        content: Text(
          allDevices
              ? 'Your staff sessions on the mobile app and other devices will end.'
              : 'You will need to sign in again to open your workspace.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Sign out'),
          ),
        ],
      ),
    );
    if (!mounted || confirmation != true) return;
    setState(() => _signingOut = true);
    try {
      await widget.api.signOut(allDevices: allDevices);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(apiError(error))));
      }
    } finally {
      if (mounted) setState(() => _signingOut = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final session = widget.session;
    final theme = Theme.of(context);
    return ScreenList(
      children: [
        Text('Account', style: theme.textTheme.headlineMedium),
        const SizedBox(height: 18),
        SurfacePanel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                Icons.account_circle_outlined,
                size: 36,
                color: theme.colorScheme.primary,
              ),
              const SizedBox(height: 10),
              Text(session.displayName, style: theme.textTheme.titleLarge),
              Text(
                session.roleName,
                style: TextStyle(color: theme.colorScheme.onSurfaceVariant),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                children: [
                  Chip(
                    label: Text(
                      '${session.outletSlugs.length} assigned outlets',
                    ),
                  ),
                  if (session.stationSlugs.isNotEmpty)
                    Chip(
                      label: Text('${session.stationSlugs.length} stations'),
                    ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        if (session.roleSlug == 'role-owner' &&
            session.businessSlug != null) ...[
          SurfacePanel(
            padding: EdgeInsets.zero,
            child: CafeActionTile(
              icon: Icons.credit_card_outlined,
              title: 'Subscription',
              subtitle: 'View plan, renewal dates and invoices',
              onTap: () => _open(
                SubscriptionPage(
                  api: widget.api,
                  businessSlug: session.businessSlug!,
                ),
              ),
            ),
          ),
          const SizedBox(height: 20),
        ],
        Text('Security', style: theme.textTheme.titleLarge),
        const SizedBox(height: 10),
        SurfacePanel(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              CafeActionTile(
                icon: Icons.key_outlined,
                title: 'Change password',
                subtitle: 'Update your staff password',
                onTap: () => _open(
                  CredentialPage(api: widget.api, task: CredentialTask.change),
                ),
              ),
              const Divider(height: 1, indent: 16, endIndent: 16),
              ListTile(
                enabled: !_signingOut,
                leading: const Icon(Icons.devices_rounded),
                title: const Text('Sign out on all devices'),
                onTap: () => _confirmSignOut(allDevices: true),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        SurfacePanel(
          padding: EdgeInsets.zero,
          child: CafeActionTile(
            icon: Icons.wifi_tethering_rounded,
            title: 'Service connection',
            subtitle: 'Check the API and database',
            onTap: () => _open(ConnectionPage(api: widget.api)),
          ),
        ),
        const SizedBox(height: 16),
        OutlinedButton.icon(
          onPressed: _signingOut
              ? null
              : () => _confirmSignOut(allDevices: false),
          icon: const Icon(Icons.logout_rounded),
          label: Text(_signingOut ? 'Signing out…' : 'Sign out'),
        ),
      ],
    );
  }
}
