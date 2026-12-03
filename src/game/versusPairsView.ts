/**
 * How a versus Matching pairs board shows in one browser: plain functions, so
 * `node --test` can check them. Each browser sees only its own progress.
 */
import type { BoardTile } from "./types.ts";

/**
 * "waiting": in a pair sent to the server and not judged yet. "right": locked
 * in, leaving the board. "gone": locked in before. "wrong": the pair that put
 * this player out. "dead": out of play, the board ended or this player is out.
 */
export type PairTileState =
  "free" | "waiting" | "right" | "gone" | "wrong" | "dead";

/** What one browser knows about its copy of the board. */
export interface PairsBoard {
  /** Keys of this seat's tiles the server locked in. */
  own: readonly string[];
  /** Those of them already locked in when the board showed: drawn as gaps, not leaving again. */
  seenOwn: readonly string[];
  /** The pairs this browser sent, as tile keys. */
  sent: readonly (readonly [string, string])[];
  /** Those of them still waiting for the server's reply; one whose send failed is picked again. */
  flying: readonly (readonly [string, string])[];
  /** A wrong pair put this player out of the round. */
  out: boolean;
  /** The round's result is in. */
  ended: boolean;
}

/** How a tile stands. Only a "free" tile can be picked. */
export function pairTileState(board: PairsBoard, key: string): PairTileState {
  if (board.own.includes(key)) {
    return board.seenOwn.includes(key) ? "gone" : "right";
  }

  const inPair = (pairs: PairsBoard["sent"]) =>
    pairs.some((pair) => pair.includes(key));

  if (board.out && !board.ended) {
    return inPair(board.sent) ? "wrong" : "dead";
  }

  if (board.ended) {
    return "dead";
  }

  return inPair(board.flying) ? "waiting" : "free";
}

/** The tiles in their places: the board's own while it is on, and once its result shows the pairs, side by side, word then meaning. */
export function shownTiles(
  tiles: readonly BoardTile[],
  pairs: readonly (readonly [string, string])[] | undefined,
): readonly BoardTile[] {
  if (!pairs) {
    return tiles;
  }

  return pairs.flatMap((pair) =>
    pair.flatMap((key) => tiles.filter((t) => t.key === key)),
  );
}
