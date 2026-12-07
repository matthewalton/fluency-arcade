import type { Leaderboards } from "@fluency-arcade/core/features/leaderboard/leaderboard";

import type { Account } from "./data/leaderboard";

/** Holds the viewer's own row: no shared cache may keep it. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The leaderboards route's GET, for the mobile app, which can't take the
 * web's `loadLeaderboards` read from a page: every board of the path's pack
 * with the viewer's own row on each, the sign-in row for a guest. The
 * session and the read are passed in so it can be tested without a database
 * (`route.ts` passes the real ones). 404 for an unknown pack.
 */
export function leaderboardsGet(deps: {
  currentAccount: () => Promise<Account | null>;
  isPackId: (id: string) => boolean;
  readLeaderboards: (
    account: Account | null,
    packId: string,
  ) => Promise<Leaderboards>;
}) {
  return async function GET(
    _request: Request,
    ctx: RouteContext<"/api/packs/[packId]/leaderboards">,
  ) {
    const { packId } = await ctx.params;

    if (!deps.isPackId(packId)) {
      return new Response(null, { status: 404, headers: PRIVATE });
    }

    const account = await deps.currentAccount();

    return Response.json(await deps.readLeaderboards(account, packId), {
      headers: PRIVATE,
    });
  };
}
