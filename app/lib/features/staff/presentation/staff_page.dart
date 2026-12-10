import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/features/staff/data/models/access_role.dart';
import 'package:cafepos_mobile/features/staff/data/models/staff_membership.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';

import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

import 'package:cafepos_mobile/features/staff/presentation/widgets/role_editor.dart';

class StaffPage extends StatefulWidget {
  const StaffPage({super.key, required this.api, required this.session});
  final CafeApi api;
  final StaffSession session;

  @override
  State<StaffPage> createState() => _StaffPageState();
}

class _StaffPageState extends State<StaffPage> {
  Future<List<StaffMembership>>? _members;
  Future<List<AccessRole>>? _roles;

  @override
  void initState() {
    super.initState();
    if (widget.session.can('staff.view')) _members = widget.api.memberships();
    if (widget.session.can('roles.view')) _roles = widget.api.roles();
  }

  OpsActions actions() => OpsActions(
    api: widget.api,
    session: widget.session,
    context: context,
    refresh: () {
      if (mounted && _members != null) {
        final members = widget.api.memberships();
        setState(() {
          _members = members;
        });
      }
    },
  );

  Future<void> editRole([AccessRole? role]) async {
    final saved = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => RoleEditor(api: widget.api, role: role),
    );
    if (saved == true && mounted) {
      setState(() => _roles = widget.api.roles());
    }
  }

  Future<void> invite() async {
    try {
      final currentRoles = await _roles ?? const <AccessRole>[];
      final outlets = await widget.api.outlets();
      if (!mounted) return;
      final roles = {
        for (final role in currentRoles)
          if (role.assignable) role.slug: role.name,
      };
      if (roles.isEmpty || outlets.isEmpty) {
        await actions().info(
          'Invite staff',
          const Text('No assignable roles or outlets are available.'),
        );
        return;
      }
      final expiry = DateTime.now()
          .toUtc()
          .add(const Duration(days: 1))
          .toIso8601String();
      final command = actions();
      await command.command(
        title: 'Invite staff',
        path: '/staff/invitations',
        description:
            'Issue a one-time invitation code for the new staff member.',
        fields: [
          const OpsField('email', 'Staff email'),
          OpsField('role', 'Role', options: roles),
          OpsField(
            'outlet',
            'Outlet',
            options: {for (final outlet in outlets) outlet.slug: outlet.name},
          ),
          const OpsField(
            'stations',
            'Station slugs (optional)',
            required: false,
          ),
        ],
        body: (form) => {
          'identifier': form['email'],
          'roleSlug': form['role'],
          'outletSlugs': [form['outlet']],
          'stationSlugs': form['stations']!
              .split(RegExp(r'[\s,]+'))
              .where((slug) => slug.isNotEmpty)
              .toList(),
          'expiresAt': expiry,
        },
        onSuccess: (result) => command.info(
          'Invitation code',
          SelectableText(result['inviteToken'] as String),
        ),
      );
    } on Object catch (error) {
      if (mounted) await actions().info('Invite staff', Text(apiError(error)));
    }
  }

  Future<void> memberAction(String action, StaffMembership member) async {
    final command = actions();
    final path = '/staff/memberships/${member.slug}';
    if (action == 'role') {
      try {
        final roles = await _roles ?? const <AccessRole>[];
        if (!mounted) return;
        await command.command(
          title: 'Change staff role',
          path: path,
          method: 'PUT',
          description: 'Choose a role for ${member.displayName}.',
          fields: [
            OpsField(
              'role',
              'Role',
              initial: member.roleSlug,
              options: {
                for (final role in roles)
                  if (role.assignable) role.slug: role.name,
              },
            ),
          ],
          body: (values) => {
            'roleSlug': values['role'],
            'outletSlugs': member.outletSlugs,
            'status': member.status,
          },
        );
      } on Object catch (error) {
        if (mounted) {
          await command.info('Change staff role', Text(apiError(error)));
        }
      }
      return;
    }
    if (action == 'reset') {
      await command.command(
        title: 'Issue password reset',
        path: '$path/password-reset',
        description:
            'Create a 30-minute password reset code for ${member.displayName}.',
        onSuccess: (result) => command.info(
          'Reset code',
          SelectableText(result['resetToken'] as String),
        ),
      );
    } else {
      final wouldActivate = member.status == 'suspended';
      await command.command(
        title: wouldActivate ? 'Reactivate staff' : 'Suspend staff',
        path: path,
        method: 'PUT',
        description: 'Confirm this account change for ${member.displayName}.',
        body: (_) => {
          'roleSlug': member.roleSlug,
          'outletSlugs': member.outletSlugs,
          'status': wouldActivate ? 'active' : 'suspended',
        },
      );
    }
  }

  Widget? memberMenu(StaffMembership member) {
    if (!widget.session.can('staff.manage') ||
        member.slug == widget.session.userSlug ||
        member.status == 'removed' ||
        _roles == null) {
      return null;
    }
    return FutureBuilder<List<AccessRole>>(
      future: _roles,
      builder: (context, snapshot) {
        if (!(snapshot.data?.any(
              (role) => role.assignable && role.slug == member.roleSlug,
            ) ??
            false)) {
          return const SizedBox.shrink();
        }
        return PopupMenuButton<String>(
          tooltip: 'Manage ${member.displayName}',
          onSelected: (action) => memberAction(action, member),
          itemBuilder: (_) => [
            const PopupMenuItem(value: 'role', child: Text('Change role')),
            PopupMenuItem(
              value: 'status',
              child: Text(
                member.status == 'suspended' ? 'Reactivate' : 'Suspend',
              ),
            ),
            if (member.status == 'active' &&
                widget.session.roleSlug == 'role-owner')
              const PopupMenuItem(
                value: 'reset',
                child: Text('Reset password'),
              ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final tabs = [
      if (_members != null) const Tab(text: 'Team'),
      if (_roles != null) const Tab(text: 'Roles'),
    ];
    return DefaultTabController(
      length: tabs.length,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Staff access'),
          actions: [
            if (widget.session.can('roles.manage'))
              IconButton(
                tooltip: 'Create role',
                icon: const Icon(Icons.add_moderator_outlined),
                onPressed: () => editRole(),
              ),
            if (widget.session.can('staff.invite') && _roles != null)
              IconButton(
                icon: const Icon(Icons.person_add_alt_1),
                tooltip: 'Invite staff',
                onPressed: invite,
              ),
          ],
          bottom: tabs.length > 1 ? TabBar(tabs: tabs) : null,
        ),
        body: TabBarView(
          children: [
            if (_members != null)
              ScreenList(
                children: [
                  AsyncPanel<List<StaffMembership>>(
                    future: _members!,
                    retry: () {
                      final next = widget.api.memberships();
                      setState(() {
                        _members = next;
                      });
                    },
                    builder: (members) => members.isEmpty
                        ? const MessagePanel(
                            icon: Icons.group_outlined,
                            message: 'No staff in your assigned scope.',
                          )
                        : SurfacePanel(
                            padding: EdgeInsets.zero,
                            child: Column(
                              children: members.map((member) {
                                final status = switch (member.status) {
                                  'active' => 'Active',
                                  'suspended' => 'Suspended',
                                  'removed' => 'Removed',
                                  _ => member.status,
                                };
                                return ListTile(
                                  leading: const Icon(Icons.person_outline),
                                  title: Text(member.displayName),
                                  trailing: memberMenu(member),
                                  subtitle: Text(
                                    '${staffRoleName(member.roleSlug)} · $status',
                                  ),
                                );
                              }).toList(),
                            ),
                          ),
                  ),
                ],
              ),
            if (_roles != null)
              ScreenList(
                children: [
                  AsyncPanel<List<AccessRole>>(
                    future: _roles!,
                    retry: () {
                      final next = widget.api.roles();
                      setState(() {
                        _roles = next;
                      });
                    },
                    builder: (roles) => roles.isEmpty
                        ? const MessagePanel(
                            icon: Icons.badge_outlined,
                            message: 'No roles are visible to your account.',
                          )
                        : SurfacePanel(
                            padding: EdgeInsets.zero,
                            child: Column(
                              children: roles
                                  .map(
                                    (role) => ExpansionTile(
                                      leading: const Icon(Icons.badge_outlined),
                                      title: Text(role.name),
                                      subtitle: Text(
                                        '${role.permissions.length} staff permissions',
                                      ),
                                      children: [
                                        if (widget.session.can(
                                              'roles.manage',
                                            ) &&
                                            role.assignable)
                                          TextButton(
                                            onPressed: () => editRole(role),
                                            child: Text(
                                              role.editable
                                                  ? 'Edit permissions'
                                                  : 'Copy as custom role',
                                            ),
                                          ),
                                        Padding(
                                          padding: const EdgeInsets.fromLTRB(
                                            16,
                                            0,
                                            16,
                                            16,
                                          ),
                                          child: role.permissions.isEmpty
                                              ? const Text(
                                                  'This role has no staff permissions.',
                                                )
                                              : Wrap(
                                                  spacing: 8,
                                                  runSpacing: 4,
                                                  children: role.permissions
                                                      .map(
                                                        (permission) => Chip(
                                                          label: Text(
                                                            permission,
                                                          ),
                                                        ),
                                                      )
                                                      .toList(),
                                                ),
                                        ),
                                      ],
                                    ),
                                  )
                                  .toList(),
                            ),
                          ),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}
