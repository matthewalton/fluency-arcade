/**
 * Matching pairs in a versus room (ADR 0012): one shared board both players
 * race on, how its pairs are judged and claimed, and when it ends. Both
 * browsers see the same tiles in the same places, each with an opaque key and
 * never its item id; which tiles pair is known only to the server until a
 * pair is claimed. Relative imports keep it loadable by `node --test`.
 */
import { MATCH, VERSUS } from "@fluency-arcade/core/config/game";
import {
  boardRound,
  pairOf,
  tilesOf,
} from "@fluency-arcade/core/game/minigames/matching-pairs/matchingPairsRounds";
import type { BoardTile, Round } from "@fluency-arcade/core/game/types";
import { rankOrder } from "@fluency-arcade/core/lib/random";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import type { Seat } from "./versus.ts";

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

/** The board's tiles a pair of tile keys names, as sent: each one's word id, side and text. */
export function pairTiles(
  round: Pick<Round, "board">,
  rank: Rank,
  given: string,
): { itemId: string; side: TileSide; text: string }[] {
  const tiles = (round.board?.pairs ?? []).flatMap((p) =>
    (["word", "meaning"] as const).map((side) => ({
      key: tileKey(rank, p.itemId, side),
      itemId: p.itemId,
      side,
      text: p[side].text,
    })),
  );

  return given.split(PAIR_SEPARATOR).flatMap((key) => {
    const tile = tiles.find((t) => t.key === key);

    return tile
      ? [{ itemId: tile.itemId, side: tile.side, text: tile.text }]
      : [];
  });
}

/** The tile keys of claimed pairs (word ids): each word tile's key, then its meaning's. */
export const claimedKeys = (rank: Rank, claimed: readonly string[]): string[] =>
  claimed.flatMap((itemId) => [
    tileKey(rank, itemId, "word"),
    tileKey(rank, itemId, "meaning"),
  ]);

/** Each seat's claimed pairs on a board, as word ids. */
export type Claims = Record<Seat, readonly string[]>;

/** Who takes a board: the seat with more pairs; null at equal pairs, a draw. */
export function boardWinner(claims: Claims): Seat | null {
  const { p1, p2 } = claims;

  return p1.length > p2.length ? "p1" : p2.length > p1.length ? "p2" : null;
}

/**
 * A right pair claimed by `seat`: null when either seat already holds it (the
 * first claim the server receives wins the tiles). The board ends once the
 * seat has `pairsToWin` pairs, or once all `pairs` on it are claimed (a board
 * can deal fewer than a full one), and the seat with more pairs takes it.
 */
export function claimPair(
  claims: Claims,
  seat: Seat,
  itemId: string,
  pairs: number = MATCH.pairsPerBoard,
): { claims: Claims; ended: boolean; winner: Seat | null } | null {
  if (claims.p1.includes(itemId) || claims.p2.includes(itemId)) {
    return null;
  }

  const next = { ...claims, [seat]: [...claims[seat], itemId] };
  const ended =
    next[seat].length >= MATCH.pairsToWin ||
    next.p1.length + next.p2.length >= pairs;

  return {
    claims: next,
    ended,
    winner: ended ? boardWinner(next) : null,
  };
}

/** When a wrong pair's lockout ends, as stored in the seat's answer column: an ISO time, so it compares as text too. */
export const lockoutUntil = (now: Date): string =>
  new Date(now.getTime() + VERSUS.pairLockoutMs).toISOString();

/** A lockout's end by the server's clock, for the browsers; null with no wrong pair. */
export const lockoutEndMs = (until: string | null): number | null =>
  until == null ? null : new Date(until).getTime();
