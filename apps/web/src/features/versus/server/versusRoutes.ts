import {
  type RoomView,
  SEAT_TOKEN_HEADER,
} from "@fluency-arcade/core/features/versus/versus";
import type { RealtimeGrant } from "@fluency-arcade/core/lib/realtime";

/** The app keeps a room in memory only; no other cache may keep a seat's view. */
const PRIVATE = { "Cache-Control": "private, no-store" };

type Code = unknown;
type Token = string | null;

/** The Versus moves (`versusMoves.ts`) as the routes call them: each with its caches expired the route handler's way. */
export interface RouteMoves {
  createRoom: (
    input: unknown,
  ) => Promise<{ code: string; token: string } | null>;
  joinRoom: (
    code: Code,
  ) => Promise<
    { ok: true; token: string } | { ok: false; error: "missing" | "full" }
  >;
  answerRound: (
    code: Code,
    token: Token,
    n: unknown,
    given: unknown,
  ) => Promise<RoomView>;
  sendRaceWords: (
    code: Code,
    token: Token,
    from: unknown,
    words: unknown,
  ) => Promise<RoomView>;
  requestRematch: (code: Code, token: Token) => Promise<RoomView>;
  leaveRoom: (code: Code, token: Token) => Promise<void>;
  sawMatchEnd: (code: Code, token: Token) => Promise<void>;
  listenToken: (code: Code, token: Token) => Promise<RealtimeGrant | null>;
}

interface CodeContext {
  params: Promise<{ code: string }>;
}

/** A body field, left for the move to check; undefined when the body has none. */
const field = (body: unknown, name: string): unknown =>
  typeof body === "object" && body !== null
    ? Reflect.get(body, name)
    : undefined;

/** The request's JSON body; null for one that isn't JSON. */
async function bodyOf(request: Request): Promise<{ body: unknown } | null> {
  try {
    return { body: await request.json() };
  } catch {
    return null;
  }
}

const json = (value: unknown) => Response.json(value, { headers: PRIVATE });
const badRequest = () => new Response(null, { status: 400, headers: PRIVATE });
const done = () => new Response(null, { status: 204, headers: PRIVATE });

/**
 * The mobile app's Versus routes, which it calls in place of the web's
 * server actions, one route per action: each passes the path's room code,
 * the seat token from the same header the room's GET reads, and the JSON
 * body's fields to the move the action calls, and answers what the move
 * answered. The account comes from the session cookie inside the move. The
 * moves are passed in so the routes can be tested without a database. The
 * session cookie is SameSite=Lax, so another site's page can't send it with
 * a POST; the app sends it by hand.
 */
export function versusPosts(moves: RouteMoves) {
  const seat = async (request: Request, ctx: CodeContext) => ({
    code: (await ctx.params).code,
    token: request.headers.get(SEAT_TOKEN_HEADER),
  });

  return {
    create: async (request: Request) => {
      const sent = await bodyOf(request);

      return sent ? json(await moves.createRoom(sent.body)) : badRequest();
    },
    join: async (_request: Request, ctx: CodeContext) => {
      return json(await moves.joinRoom((await ctx.params).code));
    },
    answer: async (request: Request, ctx: CodeContext) => {
      const { code, token } = await seat(request, ctx);
      const sent = await bodyOf(request);

      return sent
        ? json(
            await moves.answerRound(
              code,
              token,
              field(sent.body, "n"),
              field(sent.body, "given"),
            ),
          )
        : badRequest();
    },
    raceWords: async (request: Request, ctx: CodeContext) => {
      const { code, token } = await seat(request, ctx);
      const sent = await bodyOf(request);

      return sent
        ? json(
            await moves.sendRaceWords(
              code,
              token,
              field(sent.body, "from"),
              field(sent.body, "words"),
            ),
          )
        : badRequest();
    },
    rematch: async (request: Request, ctx: CodeContext) => {
      const { code, token } = await seat(request, ctx);

      return json(await moves.requestRematch(code, token));
    },
    leave: async (request: Request, ctx: CodeContext) => {
      const { code, token } = await seat(request, ctx);

      await moves.leaveRoom(code, token);

      return done();
    },
    sawEnd: async (request: Request, ctx: CodeContext) => {
      const { code, token } = await seat(request, ctx);

      await moves.sawMatchEnd(code, token);

      return done();
    },
    listen: async (request: Request, ctx: CodeContext) => {
      const { code, token } = await seat(request, ctx);

      return json(await moves.listenToken(code, token));
    },
  };
}
