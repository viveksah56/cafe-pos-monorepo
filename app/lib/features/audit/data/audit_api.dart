part of 'package:cafepos_mobile/core/api/cafe_api.dart';

extension AuditApi on CafeApi {
  Future<(List<AuditLogEntry>, String?)> auditPage({
    String? outcome,
    String? query,
    String? cursor,
  }) async {
    final search = Uri(
      queryParameters: {
        'limit': '35',
        'outcome': ?outcome,
        if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
        'cursor': ?cursor,
      },
    ).query;
    final response = await _send('/audit?$search', authenticated: true);
    final envelope = _envelope(response);
    final entries = _rows(
      response,
      envelope.data,
    ).map(AuditLogEntry.fromJson).toList();
    return (entries, envelope.meta.nextCursor);
  }
}
