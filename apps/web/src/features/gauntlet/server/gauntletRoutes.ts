import type { BestRuns } from "@fluency-arcade/core/features/gauntlet/bestRuns";

/** The app keeps the best runs with TanStack Query; no other cache may keep an account's runs. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The Gauntlet bests route's GET, for the mobile app, which can't take the
 * web's `loadGauntletBests` read from a page: the signed-in account's best
 * run per mode in the path's pack, 0 where it has none. The session and the
 * read are passed in so it can be tested without a database (`route.ts`
 * passes the real ones). 401 for a guest, 404 for an unknown pack.
 */
export function gauntletBestsGet(deps: {
  currentUserId: () => Promise<string | null>;
  isPackId: (id: string) => boolean;
  loadBestRuns: (userId: string, packId: string) => Promise<BestRuns>;
}) {
  return async function GET(
    _request: Request,
    ctx: RouteContext<"/api/packs/[packId]/gauntlet">,
  ) {
    const userId = await deps.currentUserId();

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId } = await ctx.params;

    if (!deps.isPackId(packId)) {
      return new Response(null, { status: 404, headers: PRIVATE });
    }

    return Response.json(await deps.loadBestRuns(userId, packId), {
      headers: PRIVATE,
    });
  };
}

/**
 * The Gauntlet runs route's POST, for the mobile app, which can't call the
 * web's `saveGauntletRun` server action: saves a finished run to the
 * signed-in account, then expires the web's cached runs as the action does,
 * so the run shows in the web's bests and leaderboards. 204 once saved (a
 * run sent twice is kept once), 401 for a guest, 400 for a body that isn't
 * JSON or a run the write refuses. The session cookie is SameSite=Lax, so
 * another site's page can't send it with a POST; the app sends it by hand.
 */
export function gauntletRunPost(deps: {
  currentUserId: () => Promise<string | null>;
  /** False for a run it refuses, which isn't saved. */
  writeGauntletRun: (userId: string, input: unknown) => Promise<boolean>;
  expireRuns: () => void;
}) {
  return async function POST(request: Request) {
    const userId = await deps.currentUserId();

    if (!userId) {
      return new Response(null, { status: 401 });
    }

    let input: unknown;

    try {
      input = await request.json();
    } catch {
      return new Response(null, { status: 400 });
    }

    if (!(await deps.writeGauntletRun(userId, input))) {
      return new Response(null, { status: 400 });
    }

    deps.expireRuns();

    return new Response(null, { status: 204 });
  };
}
