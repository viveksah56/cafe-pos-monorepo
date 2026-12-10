import 'dart:convert';

import 'package:http/http.dart' as http;

http.Response envelopeResponse(
  Map<String, Object?> body,
  int status, {
  Map<String, String>? headers,
}) {
  final meta = Map<String, Object?>.from(body['meta'] as Map? ?? {});
  if (meta.containsKey('nextCursor')) {
    meta['pagination'] = {
      'limit': 100,
      'nextCursor': meta.remove('nextCursor'),
    };
  }
  final success = status >= 200 && status < 300;
  return http.Response(
    jsonEncode({
      'data': success ? body['data'] : null,
      'status': {
        'success': success,
        'code': success ? 'SUCCESS' : 'TEST_ERROR',
        'message': body['title'] ?? 'Fixture response',
      },
      'meta': {
        'timestamp': '2026-11-29T01:44:00.000Z',
        'requestId': 'req-fixture',
        ...meta,
      },
    }),
    status,
    headers: headers ?? const {},
  );
}
