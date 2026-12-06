/**
 * How a shared versus Matching pairs board shows in one browser: plain
 * functions, so `node --test` can check them.
 */
import { VERSUS } from "@fluency-arcade/core/config/game";

/** Pips on the WRONG band, put out one by one as the lockout runs. */
export const LOCKOUT_PIPS = 3;

/** The lockout's pips still lit at `now` (server clock); 0 once it is over or with no wrong pair. */
export function lockoutPips(until: number | null, now: number): number {
  if (until == null || now >= until) {
    return 0;
  }

  return Math.min(
    LOCKOUT_PIPS,
    Math.ceil(((until - now) / VERSUS.pairLockoutMs) * LOCKOUT_PIPS),
  );
}

/**
 * "waiting": in a pair sent to the server and not judged yet. "mine" and
 * "theirs": claimed by this player or the rival, blocked for both. "wrong":
 * in the pair that locked this player out. "dimmed": free, but this player is
 * locked out. "dead": left unclaimed when the board ended.
 */
export type PairTileState =
  "free" | "waiting" | "mine" | "theirs" | "wrong" | "dimmed" | "dead";

type Pair = readonly [string, string];

/** What one browser knows about the shared board. */
export interface PairsBoard {
  /** Tile keys of the pairs this player claimed. */
  mine: readonly string[];
  /** Tile keys of the pairs the rival claimed. */
  theirs: readonly string[];
  /** The pairs this browser sent, oldest first, as tile keys. */
  sent: readonly Pair[];
  /** Those of them still waiting for the server's reply; one whose send failed is picked again. */
  flying: readonly Pair[];
  /** A wrong pair holds this player off the board for now. */
  lockedOut: boolean;
  /** The board's result is in. */
  ended: boolean;
}

const claimed = (board: PairsBoard, key: string) =>
  board.mine.includes(key) || board.theirs.includes(key);

/** The pair that locked this player out: the last one sent with neither tile claimed. */
export function wrongPair(board: PairsBoard): Pair | undefined {
  if (!board.lockedOut) {
    return undefined;
  }

  return board.sent.findLast((pair) => !pair.some((k) => claimed(board, k)));
}

/** How a tile stands. Only a "free" tile can be picked. */
export function pairTileState(board: PairsBoard, key: string): PairTileState {
  if (board.mine.includes(key)) {
    return "mine";
  }

  if (board.theirs.includes(key)) {
    return "theirs";
  }

  if (board.ended) {
    return "dead";
  }

  if (board.lockedOut) {
    return wrongPair(board)?.includes(key) ? "wrong" : "dimmed";
  }

  return board.flying.some((pair) => pair.includes(key)) ? "waiting" : "free";
}
