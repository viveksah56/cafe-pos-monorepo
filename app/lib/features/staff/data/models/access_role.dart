final class AccessRole {
  const AccessRole(
    this.slug,
    this.name,
    this.permissions, {
    this.assignable = false,
    this.editable = false,
  });

  factory AccessRole.fromJson(Map<String, dynamic> json) => AccessRole(
    json['slug'] as String,
    json['name'] as String,
    List<String>.from(json['permissions'] as List),
    assignable: json['assignable'] == true,
    editable: json['editable'] == true,
  );

  final bool assignable;
  final bool editable;
  final String slug;
  final String name;
  final List<String> permissions;
}
