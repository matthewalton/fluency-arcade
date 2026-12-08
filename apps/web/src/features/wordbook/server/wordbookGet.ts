import type { AppWordbook } from "@fluency-arcade/core/features/wordbook/wordbook";

/** The app keeps the Wordbook with TanStack Query; no other cache may keep an account's words. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The Wordbook route's GET, for the mobile app: every item of the account's
 * Wordbook in the pack, grouped by label, with FOCUS TODAY and PROGRESS.
 * The session and the read are passed in so it can be tested without a
 * database (`route.ts` passes the real ones). 401 for a guest, who has no
 * Wordbook (ADR 0008), 404 for a pack the read doesn't know.
 */
export function wordbookGet(deps: {
  currentUserId: () => Promise<string | null>;
  /** Null for a pack it doesn't know; it checks the pack. */
  readAppWordbook: (
    userId: string,
    packId: unknown,
  ) => Promise<AppWordbook | null>;
}) {
  return async function GET(
    _request: Request,
    ctx: RouteContext<"/api/packs/[packId]/wordbook">,
  ) {
    const userId = await deps.currentUserId();

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId } = await ctx.params;
    const book = await deps.readAppWordbook(userId, packId);

    return book
      ? Response.json(book, { headers: PRIVATE })
      : new Response(null, { status: 404, headers: PRIVATE });
  };
}
