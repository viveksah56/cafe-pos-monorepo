final class ApiFieldError {
  const ApiFieldError(this.code, this.message, {this.field});

  final String? field;
  final String code;
  final String message;

  factory ApiFieldError.fromJson(Object? value) {
    if (value case {'code': final String code, 'message': final String message}
        when code.isNotEmpty && message.isNotEmpty) {
      final field = value['field'];
      if (field == null || field is String) {
        return ApiFieldError(code, message, field: field as String?);
      }
    }
    throw const FormatException('Invalid field error');
  }
}
