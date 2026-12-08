/**
 * Matching pairs' rounds: plain functions with no React, so they can be
 * tested by `node --test`. A board is 6 pairs of pack words and meanings; each
 * round asks the board's lead pair (the first one not yet locked in), and the
 * player may pair any tile. The draw keeps the board between rounds.
 */
import { MATCH, MAX_TIER } from "../../../config/game.ts";
import {
  type Draw,
  drawOrder,
  dueRankOf,
  shuffle,
} from "../../../lib/random.ts";
import { wordsUpToTier } from "../../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../../packs/types.ts";
import { leadPair, lockPair, pairFields, pickRound } from "../../matchBoard.ts";
import {
  answerLang,
  langText,
  type MatchBoard,
  type MatchPair,
  type MinigameOptions,
  type Round,
  type RoundDraw,
  type RoundRules,
  targetText,
} from "../../types.ts";
import { sameAnswer } from "../shared/sameAnswer.ts";
import { practiceWords } from "../word-strike/wordStrikeRounds.ts";

/**
 * A word as a pair: the base word is the dark tile and its target form the
 * meaning. Matching pairs has no direction, since both languages are on show.
 */
export function pairOf(pack: LanguagePack, word: WordItem): MatchPair {
  const { target, base } = pack.meta;

  return {
    itemId: word.id,
    tier: word.tier,
    word: langText(base, word.base[0]),
    meaning: targetText(target, word),
  };
}

/** The round asking the board's first pair that has not been locked in. */
export function boardRound(pack: LanguagePack, board: MatchBoard): Round {
  const lead = leadPair(board);
  const { target } = pack.meta;

  return {
    ...pairFields(lead),
    promptKind: "matchToTarget",
    answerLang: answerLang(target),
    board,
  };
}

/**
 * Up to a full board's words from the draw. A word that is the same answer as
 * one already on the board is skipped, so every tile pairs with exactly one
 * other; `skipped` are those left off that way, for a later board.
 */
function dealPairs(pack: LanguagePack, next: () => WordItem, poolSize: number) {
  const words: WordItem[] = [];
  const skipped: WordItem[] = [];

  // A draw that reshuffles mid-board may need up to two passes to show every word.
  for (
    let tries = 0;
    tries < 2 * poolSize && words.length < MATCH.pairsPerBoard;
    tries++
  ) {
    const word = next();

    if (words.includes(word)) {
      continue;
    }

    if (words.some((other) => sameAnswer(pack, word, other))) {
      skipped.push(word);
    } else {
      words.push(word);
    }
  }

  return { words, skipped };
}

/**
 * The next board's words from the draw. Words left off as the same answer as
 * one on the board aren't lost from the draw: they lead the next board, so a
 * missed word still comes up early.
 */
export function nextBoardWords(
  pack: LanguagePack,
  draw: Draw<WordItem>,
  poolSize: number,
): WordItem[] {
  const { words, skipped } = dealPairs(pack, draw.next, poolSize);

  draw.putBack(skipped);

  return words;
}

export const tilesOf = (pairs: MatchPair[]): MatchBoard["tiles"] =>
  pairs.flatMap((p) => [
    { itemId: p.itemId, side: "word" as const },
    { itemId: p.itemId, side: "meaning" as const },
  ]);

/** A fresh board: the pairs, their tiles mixed in one grid, nothing locked. */
function dealBoard(
  pack: LanguagePack,
  draw: Draw<WordItem>,
  poolSize: number,
  id: string,
): MatchBoard {
  const pairs = nextBoardWords(pack, draw, poolSize).map((word) =>
    pairOf(pack, word),
  );

  return { id, pairs, tiles: shuffle(tilesOf(pairs)), locked: [] };
}

/** The words a board of this difficulty draws from. */
export const matchPool = (
  pack: LanguagePack,
  opts: MinigameOptions,
): WordItem[] => wordsUpToTier(pack, MAX_TIER[opts.difficulty]);

/** The board on the ready screen: the pack's first words, in order. */
export function sampleBoard(pack: LanguagePack, words: WordItem[]): MatchBoard {
  let i = 0;
  const pairs = dealPairs(
    pack,
    () => words[i++ % words.length],
    words.length,
  ).words.map((word) => pairOf(pack, word));

  return { id: "sample", pairs, tiles: tilesOf(pairs), locked: [] };
}

/**
 * Deals rounds on boards drawn from `pool`, a shuffled draw order that works
 * a missed word in early (ADR 0010). A cleared board, or one whose fuse ran
 * out, is replaced by the next. While a board goes on the reducer locks its
 * pairs in, so a settled round brings the board as it stood.
 */
export function startMatchDraw(
  pack: LanguagePack,
  pool: readonly WordItem[],
): RoundDraw {
  const draw = drawOrder(pool);
  let board: MatchBoard | null = null;
  let dealt = 0;

  return {
    next: () => {
      if (!board || board.locked.length >= board.pairs.length) {
        board = dealBoard(pack, draw, pool.length, String(++dealt));
      }

      return boardRound(pack, board);
    },
    settle: (round, reason) => {
      if (reason === "correct" && round.board) {
        board = lockPair(round.board, round.itemId);
      }

      // The fuse ran out: the board ends, whatever is left on it.
      if (reason === "timeout") {
        board = null;
      }
    },
    workIn: (dueItemIds) => {
      draw.workIn(dueRankOf(dueItemIds, (w) => [w.id]));
    },
  };
}

/** Matching pairs' rules, the same in every app: its sample board, its draw, and the pair the player chose. */
export const matchingPairsRules: RoundRules = {
  id: "matching-pairs",
  sampleRound: (pack, opts) =>
    boardRound(pack, sampleBoard(pack, matchPool(pack, opts))),
  startDraw: (pack, opts) => startMatchDraw(pack, matchPool(pack, opts)),
  pickRound,
  /** Boards of the missed words only; a board is smaller when fewer than six were missed. */
  startPracticeDraw: (pack, _opts, itemIds) =>
    startMatchDraw(pack, practiceWords(pack, itemIds)),
};
