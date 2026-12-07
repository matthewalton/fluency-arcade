import type {
  Wordbook,
  WordbookEntry,
} from "@fluency-arcade/core/features/wordbook/wordbook";

/** The app keeps the Wordbook with TanStack Query; no other cache may keep an account's words. */
const PRIVATE = { "Cache-Control": "private, no-store" };

type CurrentUserId = () => Promise<string | null>;

/**
 * The Wordbook page route's GET, for the mobile app, which can't call the
 * web's `loadWordbook` server action: one page of a tab (`?tab=&order=&page=`)
 * with the Wordbook's counts. The session and the read are passed in so it
 * can be tested without a database (`route.ts` passes the real ones). 401
 * for a guest, who has no Wordbook (ADR 0008), 404 for an unknown pack or a
 * query the read can't take.
 */
export function wordbookGet(deps: {
  currentUserId: CurrentUserId;
  /** Null for a pack or query it can't read; it checks both. */
  readWordbook: (
    userId: string,
    packId: unknown,
    query: unknown,
  ) => Promise<Wordbook | null>;
}) {
  return async function GET(
    request: Request,
    ctx: RouteContext<"/api/packs/[packId]/wordbook">,
  ) {
    const userId = await deps.currentUserId();

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId } = await ctx.params;
    const asked = new URL(request.url).searchParams;
    const book = await deps.readWordbook(userId, packId, {
      tab: asked.get("tab"),
      order: asked.get("order"),
      page: Number(asked.get("page")),
    });

    return book
      ? Response.json(book, { headers: PRIVATE })
      : new Response(null, { status: 404, headers: PRIVATE });
  };
}

/**
 * The Wordbook list route's GET, for the mobile app, which can't call the
 * web's `loadWordbookList` server action: a tab's whole list
 * (`?tab=&order=`), which the app searches and filters. Tested like
 * `wordbookGet`, with the same 401 and 404.
 */
export function wordbookListGet(deps: {
  currentUserId: CurrentUserId;
  /** Null for a pack, tab or order it can't read; it checks them all. */
  readWordbookList: (
    userId: string,
    packId: unknown,
    tab: unknown,
    order: unknown,
  ) => Promise<WordbookEntry[] | null>;
}) {
  return async function GET(
    request: Request,
    ctx: RouteContext<"/api/packs/[packId]/wordbook/list">,
  ) {
    const userId = await deps.currentUserId();

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId } = await ctx.params;
    const asked = new URL(request.url).searchParams;
    const list = await deps.readWordbookList(
      userId,
      packId,
      asked.get("tab"),
      asked.get("order"),
    );

    return list
      ? Response.json(list, { headers: PRIVATE })
      : new Response(null, { status: 404, headers: PRIVATE });
  };
}
