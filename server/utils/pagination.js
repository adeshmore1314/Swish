// Page/limit parsing (NFR-02). Fetch limit + 1 rows to know if more pages exist.
export function getPagination(query, defaultLimit = 10, maxLimit = 30) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}

export function sliceHasMore(docs, limit) {
  const hasMore = docs.length > limit;
  return { items: hasMore ? docs.slice(0, limit) : docs, hasMore };
}
