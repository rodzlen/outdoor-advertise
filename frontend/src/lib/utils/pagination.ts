/**
 * Pagination utility for client-side pagination
 */

export interface PaginationResult<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

/**
 * Paginate an array of items
 * @param items - Array of items to paginate
 * @param page - Current page number (1-indexed)
 * @param limit - Number of items per page
 * @returns Paginated result with metadata
 */
export function paginate<T>(
  items: T[],
  page: number = 1,
  limit: number = 10
): PaginationResult<T> {
  const start = (page - 1) * limit
  const end = start + limit

  return {
    data: items.slice(start, end),
    total: items.length,
    page,
    limit,
    totalPages: Math.ceil(items.length / limit),
  }
}
