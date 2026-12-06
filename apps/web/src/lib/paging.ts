/** Where one page of a list sits: pages count from 1, and an empty list still has page 1. */
export type PageWindow = {
  /** The page returned: the one asked for, clamped to the list. */
  page: number;
  pageCount: number;
  /** Items before this page, for `OFFSET`. */
  offset: number;
};

/**
 * The page to return for the page asked for, in a list of `total` items
 * shown `size` to a page. A page past the end (items moved since the player
 * last looked) gives the last page; one before the start gives page 1.
 */
export function pageWindow(
  asked: number,
  total: number,
  size: number,
): PageWindow {
  const pageCount = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, Math.floor(asked)), pageCount);

  return { page, pageCount, offset: (page - 1) * size };
}
