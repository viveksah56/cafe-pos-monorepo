final class StaffMembership {
  const StaffMembership({
    required this.slug,
    required this.displayName,
    required this.roleSlug,
    required this.status,
    required this.outletSlugs,
  });

  factory StaffMembership.fromJson(Map<String, dynamic> json) =>
      StaffMembership(
        slug: json['slug'] as String,
        displayName: json['displayName'] as String,
        roleSlug: json['roleSlug'] as String,
        status: json['status'] as String,
        outletSlugs: List<String>.from(json['outletSlugs'] as List),
      );

  final String slug;
  final String displayName;
  final String roleSlug;
  final String status;
  final List<String> outletSlugs;
}
