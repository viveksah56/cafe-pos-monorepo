import 'package:cafepos_mobile/core/api/api_response.dart';
import 'package:cafepos_mobile/core/errors/error_mapper.dart';
import 'package:cafepos_mobile/core/errors/network_exception.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;

void main() {
  const meta = {
    'timestamp': '2026-11-29T01:44:00.000Z',
    'requestId': 'req-test',
    'pagination': {'limit': 20, 'nextCursor': 'next'},
  };
  test('decodes object, list, primitive and null payloads', () {
    for (final data in [
      null,
      1,
      {'name': 'Tea'},
      ['Tea'],
    ]) {
      final response = ApiResponse<Object?>.fromJson({
        'data': data,
        'status': {'success': true, 'code': 'SUCCESS', 'message': 'OK'},
        'meta': meta,
      }, (value) => value);
      expect(response.data, data);
      expect(response.meta.nextCursor, 'next');
    }
  });
  test('decodes errors and rejects malformed responses', () {
    final error = responseError(
      http.Response(
        '{"data":null,"status":{"success":false,"code":"INVALID_INPUT","message":"Invalid","errors":[{"field":"items.0.quantity","code":"INVALID_TYPE","message":"Invalid quantity"}]},"meta":{"timestamp":"2026-11-29T01:44:00.000Z","requestId":"req-test"}}',
        400,
      ),
    );
    expect(error.fieldMessage('items.0.quantity'), 'Invalid quantity');
    expect(error.httpStatus, 400);
    expect(
      responseError(http.Response('<html>', 502)).code,
      'INVALID_API_RESPONSE',
    );
    expect(const CafeNetworkException.timeout().code, 'REQUEST_TIMEOUT');
  });
}
