final class StaffSession {
  const StaffSession({
    required this.userSlug,
    this.businessSlug,
    required this.displayName,
    required this.roleSlug,
    required this.outletSlugs,
    required this.stationSlugs,
    required this.permissions,
    required this.csrfToken,
    required this.expiresAt,
  });

  factory StaffSession.fromJson(Map<String, dynamic> json) => StaffSession(
    userSlug: json['userSlug'] as String,
    businessSlug: json['businessSlug'] as String?,
    displayName: json['displayName'] as String,
    roleSlug: json['roleSlug'] as String,
    outletSlugs: List<String>.from(json['outletSlugs'] as List),
    stationSlugs: List<String>.from(json['stationSlugs'] as List? ?? const []),
    permissions: Set<String>.from(json['permissions'] as List),
    csrfToken: json['csrfToken'] as String,
    expiresAt: DateTime.parse(json['expiresAt'] as String),
  );

  final String userSlug;
  final String? businessSlug;
  final String displayName;
  final String roleSlug;
  final List<String> outletSlugs;
  final List<String> stationSlugs;
  final Set<String> permissions;
  final String csrfToken;
  final DateTime expiresAt;

  bool can(String permission) => permissions.contains(permission);
  String get roleName => staffRoleName(roleSlug);
}

String staffRoleName(String slug) => switch (slug) {
  'role-platform-admin' => 'Platform admin',
  'role-owner' => 'Owner',
  'role-outlet-admin' => 'Outlet admin',
  'role-shift-manager' => 'Shift manager',
  'role-cashier' => 'Cashier',
  'role-server' => 'Server',
  'role-kitchen' => 'Kitchen / Barista',
  'role-expeditor' => 'Expeditor',
  'role-stock-clerk' => 'Stock clerk',
  'role-finance' => 'Finance',
  'role-customer' => 'Customer',
  'role-device' => 'Device / Integration',
  _ => 'Custom staff role',
};
