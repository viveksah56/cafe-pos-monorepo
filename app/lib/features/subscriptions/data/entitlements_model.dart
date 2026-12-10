import 'package:cafepos_mobile/core/models/operation_models.dart';

final class PlanUsage {
  const PlanUsage({
    required this.used,
    required this.maximum,
    required this.remaining,
    required this.unlimited,
    required this.configured,
    required this.overLimit,
    required this.excess,
    required this.canCreate,
  });

  factory PlanUsage.fromJson(PosJson json) => PlanUsage(
    used: json['used'] as int,
    maximum: json['maximum'] as int?,
    remaining: json['remaining'] as int?,
    unlimited: json['unlimited'] as bool,
    configured: json['configured'] as bool,
    overLimit: json['overLimit'] as bool,
    excess: json['excess'] as int,
    canCreate: json['canCreate'] as bool,
  );

  final int used;
  final int? maximum;
  final int? remaining;
  final bool unlimited;
  final bool configured;
  final bool overLimit;
  final int excess;
  final bool canCreate;

  String get capacity => !configured
      ? 'Limit unavailable'
      : unlimited
      ? 'Unlimited'
      : '$maximum maximum · $remaining remaining';
}

final class Entitlements {
  const Entitlements(this.access, this.features, this.limits);

  factory Entitlements.fromJson(PosJson json) => Entitlements(
    json['access'] as String,
    (json['features'] as PosJson).map(
      (key, value) => MapEntry(key, value as bool),
    ),
    (json['limits'] as PosJson).map(
      (key, value) => MapEntry(key, PlanUsage.fromJson(value as PosJson)),
    ),
  );

  final String access;
  final Map<String, bool> features;
  final Map<String, PlanUsage> limits;

  String? get notice => switch (access) {
    'grace' =>
      'Your subscription is in its grace period. Review renewal on the web.',
    'required' =>
      'Activate a subscription or trial to start new commercial operations.',
    'expired' =>
      'Your subscription has ended. Authorized recovery remains available.',
    'suspended' =>
      'Subscription operations are suspended. Contact the platform operator.',
    'invalid' =>
      'The platform operator needs to review your plan configuration.',
    _ => null,
  };
}
