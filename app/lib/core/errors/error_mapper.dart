import 'dart:convert';

import 'package:http/http.dart' as http;

import '../api/api_response.dart';
import 'api_exception.dart';

CafeApiException protocolError(http.Response response) => CafeApiException(
  'Unexpected response from Cafe Pos.',
  code: 'INVALID_API_RESPONSE',
  httpStatus: response.statusCode,
  requestId:
      response.headers['x-request-id'] ?? response.headers['x-request-ref'],
);

ApiResponse<Object?> decodeApiResponse(http.Response response) {
  try {
    return ApiResponse.fromJson(
      jsonDecode(utf8.decode(response.bodyBytes)),
      (value) => value,
    );
  } on FormatException {
    throw protocolError(response);
  }
}

CafeApiException responseError(http.Response response) {
  try {
    final envelope = decodeApiResponse(response);
    if (envelope.status.success) return protocolError(response);
    return CafeApiException(
      envelope.status.message,
      code: envelope.status.code,
      httpStatus: response.statusCode,
      requestId: envelope.meta.requestId,
      errors: envelope.status.errors,
    );
  } on CafeApiException catch (error) {
    return error;
  }
}
