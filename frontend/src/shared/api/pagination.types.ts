export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CursorPaginationMeta {
  limit: number;
  nextCursor: string | null;
}

export type ApiPagination = PaginationMeta | CursorPaginationMeta;
