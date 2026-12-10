import 'api_field_error.dart';

final class ApiStatus {
  const ApiStatus(this.success, this.code, this.message, this.errors);

  final bool success;
  final String code;
  final String message;
  final List<ApiFieldError> errors;

  factory ApiStatus.fromJson(Object? value) {
    if (value
        case {
          'success': final bool success,
          'code': final String code,
          'message': final String message,
        }
        when code.isNotEmpty && message.isNotEmpty) {
      final errors = value['errors'];
      if (value.length == 3) {
        return ApiStatus(success, code, message, const []);
      }
      if (!success && value.length == 4 && errors is List) {
        return ApiStatus(
          success,
          code,
          message,
          List.unmodifiable(errors.map(ApiFieldError.fromJson)),
        );
      }
    }
    throw const FormatException('Invalid API status');
  }
}
