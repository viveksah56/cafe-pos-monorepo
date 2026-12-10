import 'api_meta.dart';
import 'api_status.dart';

final class ApiResponse<T> {
  const ApiResponse(this.data, this.status, this.meta);

  final T? data;
  final ApiStatus status;
  final ApiMeta meta;

  factory ApiResponse.fromJson(Object? value, T Function(Object?) fromData) {
    if (value
        case {
          'data': final data,
          'status': final statusValue,
          'meta': final metaValue,
        }
        when value.length == 3) {
      final status = ApiStatus.fromJson(statusValue);
      final meta = ApiMeta.fromJson(metaValue);
      if (!status.success && data != null) {
        throw const FormatException('Error response contains a payload');
      }
      return ApiResponse(data == null ? null : fromData(data), status, meta);
    }
    throw const FormatException('Invalid API envelope');
  }
}
