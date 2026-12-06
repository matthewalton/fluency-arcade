/**
 * The duels route's POST, for the mobile app, which can't call the web's
 * server action: the session, the word history write and the cache expiry
 * are passed in so it can be tested without a database (`route.ts` passes the
 * real ones). 204 once the write ran (a duel sent twice or one it refuses is
 * dropped quietly, as the server action does), 401 for a guest, 400 for a
 * body that isn't JSON.
 */
export function duelsPost(deps: {
  currentUserId: () => Promise<string | null>;
  /** Checks the duel itself; answers the cache tags its rows changed, none when it kept nothing. */
  writeDuel: (userId: string, input: unknown) => Promise<readonly string[]>;
  expireTag: (tag: string) => void;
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

    for (const tag of await deps.writeDuel(userId, input)) {
      deps.expireTag(tag);
    }

    return new Response(null, { status: 204 });
  };
}
