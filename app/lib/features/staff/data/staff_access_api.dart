part of 'package:cafepos_mobile/core/api/cafe_api.dart';

extension StaffAccessApi on CafeApi {
  Future<void> acceptInvitation(
    String token,
    String name,
    String password,
  ) async {
    _envelope(
      await _send(
        '/staff/invitations/accept',
        method: 'POST',
        body: {'inviteToken': token, 'displayName': name, 'password': password},
      ),
    );
  }

  Future<List<StaffMembership>> memberships() =>
      _list('/staff/memberships', StaffMembership.fromJson);
  Future<List<AccessRole>> roles() => _list('/roles', AccessRole.fromJson);

  Future<List<String>> roleCapabilities() async {
    final envelope = _envelope(
      await _send('/roles?limit=1', authenticated: true),
    );
    final meta = envelope.meta.details;
    return List<String>.from(meta['capabilities'] as List? ?? const []);
  }
}
