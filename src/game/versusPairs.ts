/**
 * Matching pairs in a versus room (ADR 0012): the board a round deals and how
 * its pairs are judged. Both browsers see the same tiles in the same places,
 * each with an opaque key and never its item id; which tiles pair is known
 * only to the server. Relative imports keep it loadable by `node --test`.
 */
import { rankOrder } from "../lib/random.ts";
import type { LanguagePack } from "../packs/types.ts";
import {
  boardRound,
  pairOf,
  tilesOf,
} from "./minigames/matchingPairsRounds.ts";
import type { BoardTile, Round } from "./types.ts";

/** Joins a board's word ids into the one prompt id its round is dealt as. */
export const BOARD_SEPARATOR = ",";

/**
 * The round for a dealt board: its words as pairs, the tiles sorted by their
 * keys, so both players see the same board. Retired words still resolve.
 */
export function rankedBoardRound(
  pack: LanguagePack,
  promptId: string,
  rank: (option: string) => string,
): Round {
  const pairs = promptId.split(BOARD_SEPARATOR).map((id) => {
    const word = pack.words.find((w) => w.id === id);

    if (!word) {
      throw new Error(`Unknown word ${id} in ${pack.meta.id}`);
    }

    return pairOf(pack, word);
  });
  const tiles = rankOrder(tilesOf(pairs), (t) =>
    tileKey(rank, t.itemId, t.side),
  );

  return boardRound(pack, { id: promptId, pairs, tiles, locked: [] });
}

type Rank = (option: string) => string;
type TileSide = BoardTile["side"];

/** A tile's opaque key: its rank, a hash of the room id, match, round, item and side on the server. */
const tileKey = (rank: Rank, itemId: string, side: TileSide) =>
  rank(`${itemId}:${side}`);

/** Joins a pair's two tile keys into the answer the browser sends. */
const PAIR_SEPARATOR = "+";

/** The answer for a pair of tiles, in either order. */
export const pairGiven = (a: string, b: string) => `${a}${PAIR_SEPARATOR}${b}`;

/**
 * The round as both browsers get it: a board's tiles by key and text, and in
 * place of the item and prompt ids, the board's own key, so nothing on it
 * says which tiles pair. A round with no board is left as it is.
 */
export function seatRound(round: Round, rank: Rank): Round {
  const { board, ...rest } = round;

  if (!board) {
    return round;
  }

  const textOf = (itemId: string, side: TileSide) => {
    const pair = board.pairs.find((p) => p.itemId === itemId);

    return side === "word" ? pair?.word : pair?.meaning;
  };
  const tiles = board.tiles.flatMap(({ itemId, side }) => {
    const text = textOf(itemId, side);

    return text ? [{ key: tileKey(rank, itemId, side), side, text }] : [];
  });
  const key = rank("board");

  return { ...rest, itemId: key, promptId: key, tiles };
}

/** The word a pair of tile keys locks in: a word tile and its own meaning tile; null for any other pair. */
export function judgePair(
  round: Round,
  rank: Rank,
  given: string,
): string | null {
  const keys = given.split(PAIR_SEPARATOR);

  if (keys.length !== 2) {
    return null;
  }

  const pair = round.board?.pairs.find((p) => {
    const both = [
      tileKey(rank, p.itemId, "word"),
      tileKey(rank, p.itemId, "meaning"),
    ];

    return keys.every((k) => both.includes(k)) && keys[0] !== keys[1];
  });

  return pair?.itemId ?? null;
}

/** The tile keys of a seat's own locked pairs (word ids), for that seat's browser only. */
export const lockedKeys = (rank: Rank, locked: readonly string[]): string[] =>
  locked.flatMap((itemId) => [
    tileKey(rank, itemId, "word"),
    tileKey(rank, itemId, "meaning"),
  ]);

/** The board's pairs, shown with the round's result: each word tile's key, then its meaning's. */
export const revealedPairs = (round: Round, rank: Rank): [string, string][] =>
  (round.board?.pairs ?? []).map((p) => [
    tileKey(rank, p.itemId, "word"),
    tileKey(rank, p.itemId, "meaning"),
  ]);

/**
 * What the server does with an answer on a board: a right pair is locked in
 * for the seat, and the one that makes `clearAt` pairs clears the board and
 * wins the round (counted in the same UPDATE, so it is decided once); any
 * other pair puts the seat out of the round. Null for a round with no board.
 */
export function boardAnswer(
  round: Round,
  rank: Rank,
  given: string,
): { kind: "lock"; itemId: string; clearAt: number } | { kind: "out" } | null {
  if (!round.board) {
    return null;
  }

  const itemId = judgePair(round, rank, given);

  return itemId
    ? { kind: "lock", itemId, clearAt: round.board.pairs.length }
    : { kind: "out" };
}
