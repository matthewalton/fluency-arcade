/**
 * What a pairing does to a Matching pairs board while the duel runs: plain
 * functions with no React or packs, shared by the reducer and the tiles.
 */
import type { MatchBoard, MatchPair, Round } from "./types.ts";

export type TileSide = MatchBoard["tiles"][number]["side"];

/** A pair just made, right or wrong, whose tiles are still animating. */
export interface AnimatingPair {
  /** The outcome's `fxKey`, which tells animating pairs apart. */
  key: number;
  /** The word tile's item. */
  itemId: string;
  reason: "correct" | "wrong";
  /** The text of the meaning tile picked. */
  given?: string;
  /** Points the pair scored; 0 when wrong. */
  points: number;
  /** Controller clock (ms) when the animation is over. */
  doneAt: number;
}

/** "gone": the pair has left the board. "dead": the board's fuse ran out with the tile still on it. */
export type TileState = "free" | "right" | "wrong" | "dead" | "gone";

/** Whether this tile is one of the two that made the animating pair. */
function inPair(
  board: MatchBoard,
  pair: AnimatingPair,
  itemId: string,
  side: TileSide,
): boolean {
  if (side === "word" || pair.reason === "correct") {
    return pair.itemId === itemId;
  }

  return (
    board.pairs.find((p) => p.itemId === itemId)?.meaning.text === pair.given
  );
}

/** How a tile stands. Only a "free" tile can be picked. */
export function tileState(
  board: MatchBoard,
  animating: readonly AnimatingPair[],
  timedOut: boolean,
  itemId: string,
  side: TileSide,
): TileState {
  const pair = animating.find((a) => inPair(board, a, itemId, side));

  if (pair?.reason === "correct") {
    return "right";
  }

  if (board.locked.includes(itemId)) {
    return "gone";
  }

  if (timedOut) {
    return "dead";
  }

  return pair ? "wrong" : "free";
}

/** The round's fields that belong to one pair of its board. */
export const pairFields = (
  pair: MatchPair,
): Pick<
  Round,
  "itemId" | "promptId" | "tier" | "prompt" | "accepted" | "reveal"
> => ({
  itemId: pair.itemId,
  promptId: pair.itemId,
  tier: pair.tier,
  prompt: pair.word,
  accepted: [pair.meaning.text],
  reveal: pair.meaning,
});

/** The same round asking the pair the player chose; a wrong pairing is a miss for the word they started from. */
export function pickRound(round: Round, itemId: string): Round {
  const pair = round.board?.pairs.find((p) => p.itemId === itemId);

  return pair ? { ...round, ...pairFields(pair) } : round;
}

/** The first pair not yet locked in, which the board's next round asks. */
export const leadPair = (board: MatchBoard): MatchPair =>
  board.pairs.find((p) => !board.locked.includes(p.itemId)) ?? board.pairs[0];

/** The board once this round's pair is locked in. */
export const lockPair = (board: MatchBoard, itemId: string): MatchBoard => ({
  ...board,
  locked: [...board.locked, itemId],
});

/** The round that follows a pairing on a board that goes on: a right pair is locked in, and the lead pair is asked. */
export function afterPairing(
  round: Round,
  board: MatchBoard,
  reason: AnimatingPair["reason"],
): Round {
  const next = reason === "correct" ? lockPair(board, round.itemId) : board;

  return { ...round, ...pairFields(leadPair(next)), board: next };
}
