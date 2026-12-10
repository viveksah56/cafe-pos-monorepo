import 'pagination_meta.dart';

final class ApiMeta {
  const ApiMeta(this.timestamp, this.requestId, this.pagination, this.details);

  final DateTime timestamp;
  final String requestId;
  final PaginationMeta? pagination;
  final Map<String, dynamic> details;

  String? get nextCursor => switch (pagination) {
    CursorPagination(:final nextCursor) => nextCursor,
    _ => null,
  };

  factory ApiMeta.fromJson(Object? value) {
    if (value
        case {
          'timestamp': final String timestamp,
          'requestId': final String requestId,
        }
        when requestId.isNotEmpty && timestamp.endsWith('Z')) {
      final time = DateTime.tryParse(timestamp);
      if (time != null && time.isUtc) {
        final pagination = value.containsKey('pagination')
            ? PaginationMeta.fromJson(value['pagination'])
            : null;
        final details = Map<String, dynamic>.from(value)
          ..remove('timestamp')
          ..remove('requestId')
          ..remove('pagination');
        return ApiMeta(time, requestId, pagination, Map.unmodifiable(details));
      }
    }
    throw const FormatException('Invalid API metadata');
  }
}
