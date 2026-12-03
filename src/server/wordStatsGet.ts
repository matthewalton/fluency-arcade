import type { WordbookDetail } from "./data/wordbookDetail";

/** TanStack Query keeps the stats in the browser; no other cache may keep an account's stats. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The word stats route's GET, with the session and round log reads passed in
 * so it can be tested without a database (`route.ts` passes the real ones).
 * 200 with the opened row's stats, 401 for a guest, 404 for an unknown pack
 * or an item that isn't in it.
 */
export function wordStatsGet(read: {
  currentUserId: () => Promise<string | null>;
  /** Null for an unknown pack or item; it checks both. */
  loadWordbookItem: (
    packId: unknown,
    itemId: unknown,
  ) => Promise<WordbookDetail | null>;
}) {
  return async function GET(
    _request: Request,
    ctx: { params: Promise<{ packId: string; itemId: string }> },
  ) {
    if (!(await read.currentUserId())) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId, itemId } = await ctx.params;
    const detail = await read.loadWordbookItem(packId, itemId);

    return detail
      ? Response.json(detail, { headers: PRIVATE })
      : new Response(null, { status: 404, headers: PRIVATE });
  };
}
