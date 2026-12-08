import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";

/** TanStack Query keeps the stats in the browser; no other cache may keep an account's stats. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The word stats route's GET, with the session and round log reads passed in
 * so it can be tested without a database (`route.ts` passes the real ones).
 * 200 with the opened row's stats, 401 for a guest, 404 for an unknown pack,
 * an item that isn't in it or one the account never answered.
 */
export function wordStatsGet(read: {
  currentUserId: () => Promise<string | null>;
  /** Null for an unknown pack or item, which it checks, or an item never answered. */
  loadWordbookItem: (
    userId: string,
    packId: unknown,
    itemId: unknown,
  ) => Promise<WordbookDetail | null>;
}) {
  return async function GET(
    _request: Request,
    ctx: RouteContext<"/api/packs/[packId]/words/[itemId]/stats">,
  ) {
    // Read once: a second session lookup would slow every open and prefetch.
    const userId = await read.currentUserId();

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId, itemId } = await ctx.params;
    const detail = await read.loadWordbookItem(userId, packId, itemId);

    return detail
      ? Response.json(detail, { headers: PRIVATE })
      : new Response(null, { status: 404, headers: PRIVATE });
  };
}
