final class AuditLogEntry {
  const AuditLogEntry({
    required this.slug,
    required this.action,
    required this.outcome,
    required this.actorType,
    required this.createdAt,
    this.outletSlug,
    this.actorEmail,
    this.actorRoleSlug,
    this.deviceSlug,
    this.requiredPermission,
    this.targetSlug,
    this.deviceType,
    this.deviceOs,
    this.deviceBrowser,
    this.ipAddress,
    this.requestRef,
  });

  factory AuditLogEntry.fromJson(Map<String, dynamic> json) => AuditLogEntry(
    slug: json['slug'] as String,
    action: json['action'] as String,
    outcome: json['outcome'] as String,
    actorType: json['actorType'] as String,
    createdAt: DateTime.parse(json['createdAt'] as String),
    outletSlug: json['outletSlug'] as String?,
    actorEmail: json['actorEmail'] as String?,
    actorRoleSlug: json['actorRoleSlug'] as String?,
    deviceSlug: json['deviceSlug'] as String?,
    requiredPermission: json['requiredPermission'] as String?,
    targetSlug: json['targetSlug'] as String?,
    deviceType: json['deviceType'] as String?,
    deviceOs: json['deviceOs'] as String?,
    deviceBrowser: json['deviceBrowser'] as String?,
    ipAddress: json['ipAddress'] as String?,
    requestRef: json['requestRef'] as String?,
  );

  final String slug;
  final String action;
  final String outcome;
  final String actorType;
  final DateTime createdAt;
  final String? outletSlug;
  final String? actorEmail;
  final String? actorRoleSlug;
  final String? deviceSlug;
  final String? requiredPermission;
  final String? targetSlug;
  final String? deviceType;
  final String? deviceOs;
  final String? deviceBrowser;
  final String? ipAddress;
  final String? requestRef;
}
