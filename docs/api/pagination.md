# Pagination

Paged tenant endpoints retain their existing filters, sorting, defaults, and opaque cursor tokens. Read `meta.pagination.limit` and `meta.pagination.nextCursor`. Send the returned cursor using the existing `cursor` query parameter. A null cursor ends traversal. An empty page returns an empty array.

The shared offset helper uses page 1, limit 20, and a maximum limit of 100. Zero results have zero pages. A page beyond the last returns an empty array with no next page. `hasPreviousPage` is true for any page greater than 1. Existing cursor endpoints remain cursor-based. New offset consumers must apply identical tenant filters to their result and count queries.
