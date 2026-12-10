import 'package:cafepos_mobile/core/models/operation_models.dart';

final class MobileSubscription {
  const MobileSubscription({
    required this.planName,
    required this.interval,
    required this.status,
    required this.amountMinor,
    required this.version,
    required this.cancelAtPeriodEnd,
    this.trialEndsAt,
    this.periodStart,
    this.periodEnd,
    this.graceEndsAt,
    this.nextPlanName,
  });

  factory MobileSubscription.fromJson(PosJson json) {
    final price = json['price'] as PosJson;
    final next = json['nextPrice'] as PosJson?;
    return MobileSubscription(
      planName: price['planName'] as String,
      interval: price['interval'] as String,
      status: json['subscriptionStatus'] as String,
      amountMinor: price['amountMinor'] as int,
      version: price['version'] as int,
      cancelAtPeriodEnd: json['cancelAtPeriodEnd'] as bool,
      trialEndsAt: _date(json['trialEndsAt']),
      periodStart: _date(json['currentPeriodStart']),
      periodEnd: _date(json['currentPeriodEnd']),
      graceEndsAt: _date(json['graceEndsAt']),
      nextPlanName: next?['planName'] as String?,
    );
  }

  final String planName;
  final String interval;
  final String status;
  final int amountMinor;
  final int version;
  final bool cancelAtPeriodEnd;
  final DateTime? trialEndsAt;
  final DateTime? periodStart;
  final DateTime? periodEnd;
  final DateTime? graceEndsAt;
  final String? nextPlanName;

  DateTime? get deadline => switch (status) {
    'trialing' => trialEndsAt,
    'active' => periodEnd,
    'past_due' => graceEndsAt,
    _ => null,
  };
}

final class MobileSubscriptionInvoice {
  const MobileSubscriptionInvoice({
    required this.number,
    required this.status,
    required this.totalMinor,
    this.dueAt,
    this.receiptNumber,
  });

  factory MobileSubscriptionInvoice.fromJson(PosJson json) =>
      MobileSubscriptionInvoice(
        number: json['invoiceNumber'] as String,
        status: json['status'] as String,
        totalMinor: json['totalMinor'] as int,
        dueAt: _date(json['dueAt']),
        receiptNumber: json['receiptNumber'] as String?,
      );

  final String number;
  final String status;
  final int totalMinor;
  final DateTime? dueAt;
  final String? receiptNumber;
}

final class MobileCustomPlanOffer {
  const MobileCustomPlanOffer({
    required this.slug,
    required this.planName,
    required this.status,
    this.expiresAt,
    this.notes,
  });

  factory MobileCustomPlanOffer.fromJson(PosJson json) {
    final plan = json['plan'] as PosJson?;
    return MobileCustomPlanOffer(
      slug: json['slug'] as String,
      planName: (plan?['name'] as String?) ?? (json['planSlug'] as String),
      status: json['status'] as String,
      expiresAt: _date(json['expiresAt']),
      notes: json['notes'] as String?,
    );
  }

  final String slug;
  final String planName;
  final String status;
  final DateTime? expiresAt;
  final String? notes;
}

DateTime? _date(Object? value) =>
    value is String ? DateTime.parse(value) : null;
