final class Outlet {
  const Outlet({
    required this.slug,
    required this.name,
    required this.timeZone,
    required this.currency,
    required this.businessDate,
    this.taxEnabled = false,
    this.taxLabel = 'VAT',
    this.taxRateBps = 0,
    this.taxInclusive = true,
    this.taxId,
    this.receiptHeader,
    this.receiptFooter,
    this.receiptShowTaxId = false,
  });

  factory Outlet.fromJson(Map<String, dynamic> json) => Outlet(
    slug: json['slug'] as String,
    name: json['name'] as String,
    timeZone: json['timeZone'] as String,
    currency: json['currency'] as String,
    businessDate: json['businessDate'] as String,
    taxEnabled: (json['taxEnabled'] as bool?) ?? false,
    taxLabel: (json['taxLabel'] as String?) ?? 'VAT',
    taxRateBps: (json['taxRateBps'] as int?) ?? 0,
    taxInclusive: (json['taxInclusive'] as bool?) ?? true,
    taxId: json['taxId'] as String?,
    receiptHeader: json['receiptHeader'] as String?,
    receiptFooter: json['receiptFooter'] as String?,
    receiptShowTaxId: (json['receiptShowTaxId'] as bool?) ?? false,
  );

  final String slug;
  final String name;
  final String timeZone;
  final String currency;
  final String businessDate;
  final bool taxEnabled;
  final String taxLabel;
  final int taxRateBps;
  final bool taxInclusive;
  final String? taxId;
  final String? receiptHeader;
  final String? receiptFooter;
  final bool receiptShowTaxId;
}

final class BusinessProfile {
  const BusinessProfile({
    required this.slug,
    required this.name,
    this.tagline,
    this.logoUrl,
    this.accentColor,
    this.supportEmail,
    this.supportPhone,
    this.websiteUrl,
  });

  factory BusinessProfile.fromJson(Map<String, dynamic> json) =>
      BusinessProfile(
        slug: json['slug'] as String,
        name: json['name'] as String,
        tagline: json['tagline'] as String?,
        logoUrl: json['logoUrl'] as String?,
        accentColor: json['accentColor'] as String?,
        supportEmail: json['supportEmail'] as String?,
        supportPhone: json['supportPhone'] as String?,
        websiteUrl: json['websiteUrl'] as String?,
      );

  final String slug;
  final String name;
  final String? tagline;
  final String? logoUrl;
  final String? accentColor;
  final String? supportEmail;
  final String? supportPhone;
  final String? websiteUrl;
}
