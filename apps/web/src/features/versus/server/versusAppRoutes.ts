import { revalidateTag } from "next/cache";

import * as moves from "./versusMoves";
import { versusPosts } from "./versusRoutes";

import "server-only";

/**
 * `updateTag` is for server actions only, so a move's cache tags are expired
 * at once the way the docs give for a route handler: the web reads the app's
 * change on its next read.
 */
const expire = (tag: string) => revalidateTag(tag, { expire: 0 });

/** The mobile app's Versus routes, on the same moves as the web's server actions. */
export const VERSUS_POSTS = versusPosts({
  createRoom: moves.createRoom,
  joinRoom: moves.joinRoom,
  answerRound: (code, token, n, given) =>
    moves.answerRound(code, token, n, given, expire),
  sendRaceWords: moves.sendRaceWords,
  requestRematch: moves.requestRematch,
  leaveRoom: (code, token) => moves.leaveRoom(code, token, expire),
  sawMatchEnd: (code, token) => moves.sawMatchEnd(code, token, expire),
  listenToken: moves.listenToken,
});
