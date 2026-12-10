import '../api/api_field_error.dart';

class CafeApiException implements Exception {
  const CafeApiException(
    this.message, {
    this.code,
    this.httpStatus,
    this.requestId,
    this.errors = const [],
  });

  final String message;
  final String? code;
  final int? httpStatus;
  final String? requestId;
  final List<ApiFieldError> errors;

  String? fieldMessage(String field) {
    for (final error in errors) {
      if (error.field == field) return error.message;
    }
    return null;
  }
}
