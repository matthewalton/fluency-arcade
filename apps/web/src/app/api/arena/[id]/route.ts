import type { NextRequest } from "next/server";

import { arenaState } from "@/features/arena/server/arenaState";

/**
 * An Arena match as the signed-in player's seat sees it (#418). A route
 * handler, not a server action: the browser's polls and catch-up reads then
 * never queue in front of an answer (server actions run one at a time).
 * `?listens=1`: the browser has a voice for its pack, so Listening can be dealt.
 */
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/arena/[id]">,
) {
  const { id } = await ctx.params;
  const view = await arenaState(
    id,
    request.nextUrl.searchParams.get("listens") === "1",
  );

  return Response.json(view, { headers: { "Cache-Control": "no-store" } });
}
