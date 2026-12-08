import type { VersusRecord } from "@fluency-arcade/core/features/versus/versusRecord";

/** The app keeps the seat in memory and the record with TanStack Query; no other cache may keep either. */
const PRIVATE = { "Cache-Control": "private, no-store" };

const status = (code: 400 | 401 | 404) =>
  new Response(null, { status: code, headers: PRIVATE });

type CurrentUserId = () => Promise<string | null>;

/**
 * FIND OPPONENT's route, for the mobile app: the web's `findOpponent` action
 * with the JSON body's settings, answering the seat it took (or null, as
 * the action does). The session and the action are passed in so it can be
 * tested without a database. 401 for a guest, 400 for a body that isn't JSON.
 */
export function findPost(deps: {
  currentUserId: CurrentUserId;
  findOpponent: (
    input: unknown,
  ) => Promise<{ code: string; token: string } | null>;
}) {
  return async function POST(request: Request) {
    if (!(await deps.currentUserId())) {
      return status(401);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return status(400);
    }

    return Response.json(await deps.findOpponent(body), { headers: PRIVATE });
  };
}

/**
 * The versus record's route, for the mobile app: the signed-in account's
 * record with its Versus rating in the path's pack, the read the web's
 * FULL RECORD dialog makes. 401 for a guest, 404 for an unknown pack.
 */
export function recordGet(deps: {
  currentUserId: CurrentUserId;
  isPackId: (id: string) => boolean;
  readVersusRecord: (userId: string, packId: string) => Promise<VersusRecord>;
}) {
  return async function GET(
    _request: Request,
    ctx: { params: Promise<{ packId: string }> },
  ) {
    const userId = await deps.currentUserId();

    if (!userId) {
      return status(401);
    }

    const { packId } = await ctx.params;

    if (!deps.isPackId(packId)) {
      return status(404);
    }

    return Response.json(await deps.readVersusRecord(userId, packId), {
      headers: PRIVATE,
    });
  };
}
