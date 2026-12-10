sealed class PaginationMeta {
  const PaginationMeta(this.limit);
  final int limit;

  factory PaginationMeta.fromJson(Object? value) {
    if (value case {'limit': final int limit} when limit > 0) {
      if (value.length == 2 && value.containsKey('nextCursor')) {
        final cursor = value['nextCursor'];
        if (cursor == null || cursor is String) {
          return CursorPagination(limit, cursor as String?);
        }
      }
      if (value
          case {
            'page': final int page,
            'total': final int total,
            'totalPages': final int totalPages,
            'hasNextPage': final bool next,
            'hasPreviousPage': final bool previous,
          }
          when value.length == 6 && page > 0 && total >= 0 && totalPages >= 0) {
        return OffsetPagination(limit, page, total, totalPages, next, previous);
      }
    }
    throw const FormatException('Invalid pagination');
  }
}

final class CursorPagination extends PaginationMeta {
  const CursorPagination(super.limit, this.nextCursor);
  final String? nextCursor;
}

final class OffsetPagination extends PaginationMeta {
  const OffsetPagination(
    super.limit,
    this.page,
    this.total,
    this.totalPages,
    this.hasNextPage,
    this.hasPreviousPage,
  );
  final int page;
  final int total;
  final int totalPages;
  final bool hasNextPage;
  final bool hasPreviousPage;
}
