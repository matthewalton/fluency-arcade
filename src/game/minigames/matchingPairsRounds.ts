/**
 * Matching pairs' rounds: plain functions with no React, so they can be
 * tested by `node --test`. A board is 6 pairs of pack words and meanings; each
 * round asks the board's lead pair (the first one not yet locked in), and the
 * player may pair any tile. The draw keeps the board between rounds.
 */
import { MATCH, MAX_TIER } from "../../config/game.ts";
import { strings } from "../../i18n/strings.ts";
import { drawOrder, shuffle, type Draw } from "../../lib/random.ts";
import { wordsUpToTier } from "../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../packs/types.ts";
import { langText, type MatchBoard, type MatchPair, type MinigameOptions, type Round, type RoundDraw } from "../types.ts";
import { sameAnswer } from "./sameAnswer.ts";

/** A word as a pair: in toBase the target word is the dark tile and its meaning the base; toTarget swaps them. */
function pairOf(pack: LanguagePack, opts: MinigameOptions, word: WordItem): MatchPair {
  const { target, base } = pack.meta;
  const [word_, meaning] =
    opts.direction === "toTarget"
      ? [langText(base, word.base[0]), langText(target, word.target)]
      : [langText(target, word.target), langText(base, word.base[0])];
  return { itemId: word.id, tier: word.tier, word: word_, meaning };
}

/** The round's fields that belong to one pair of its board. */
const pairFields = (pair: MatchPair): Pick<Round, "itemId" | "promptId" | "tier" | "prompt" | "accepted" | "reveal"> => ({
  itemId: pair.itemId,
  promptId: pair.itemId,
  tier: pair.tier,
  prompt: pair.word,
  accepted: [pair.meaning.text],
  reveal: pair.meaning,
});

/** The round asking the board's first pair that has not been locked in. */
export function boardRound(pack: LanguagePack, opts: MinigameOptions, board: MatchBoard): Round {
  const lead = board.pairs.find((p) => !board.locked.includes(p.itemId)) ?? board.pairs[0];
  const { target, base } = pack.meta;
  const answer = opts.direction === "toTarget" ? target : base;
  return {
    ...pairFields(lead),
    promptKind: opts.direction === "toTarget" ? "matchToTarget" : "matchToBase",
    hint: strings.matchBoardLabel,
    answerLang: { code: answer.code, dir: answer.dir },
    board,
  };
}

/** The same round asking the pair the player chose; a wrong pairing is a miss for the word they started from. */
export function pickRound(round: Round, itemId: string): Round {
  const pair = round.board?.pairs.find((p) => p.itemId === itemId);
  return pair ? { ...round, ...pairFields(pair) } : round;
}

/**
 * Up to a full board's words from the draw. A word that is the same answer as
 * one already on the board is skipped, so every tile pairs with exactly one
 * other; `skipped` are those left off that way, for a later board.
 */
function dealPairs(pack: LanguagePack, opts: MinigameOptions, next: () => WordItem, poolSize: number) {
  const words: WordItem[] = [];
  const skipped: WordItem[] = [];
  // A draw that reshuffles mid-board may need up to two passes to show every word.
  for (let tries = 0; tries < 2 * poolSize && words.length < MATCH.pairsPerBoard; tries++) {
    const word = next();
    if (words.includes(word)) continue;
    if (words.some((other) => sameAnswer(pack, word, other))) skipped.push(word);
    else words.push(word);
  }
  return { pairs: words.map((word) => pairOf(pack, opts, word)), skipped };
}

const tilesOf = (pairs: MatchPair[]): MatchBoard["tiles"] =>
  pairs.flatMap((p) => [
    { itemId: p.itemId, side: "word" as const },
    { itemId: p.itemId, side: "meaning" as const },
  ]);

/** A fresh board: the pairs, their tiles mixed in one grid, nothing locked. */
function dealBoard(pack: LanguagePack, opts: MinigameOptions, draw: Draw<WordItem>, poolSize: number, id: string): MatchBoard {
  const { pairs, skipped } = dealPairs(pack, opts, draw.next, poolSize);
  // Not lost from the draw: they lead the next board, so a missed word still comes up early.
  draw.putBack(skipped);
  return { id, pairs, tiles: shuffle(tilesOf(pairs)), locked: [] };
}

/** The words a board of this difficulty draws from. */
export const matchPool = (pack: LanguagePack, opts: MinigameOptions): WordItem[] =>
  wordsUpToTier(pack, MAX_TIER[opts.difficulty]);

/** The board on the ready screen: the pack's first words, in order. */
export function sampleBoard(pack: LanguagePack, opts: MinigameOptions, words: WordItem[]): MatchBoard {
  let i = 0;
  const { pairs } = dealPairs(pack, opts, () => words[i++ % words.length], words.length);
  return { id: "sample", pairs, tiles: tilesOf(pairs), locked: [] };
}

/**
 * Deals rounds on boards drawn from `pool`, a shuffled draw order that works
 * a missed word in early (ADR 0010). Right pairs are locked in as rounds
 * settle; a cleared board, or one whose fuse ran out, is replaced by the next.
 * A wrong pair leaves the board as it was.
 */
export function startMatchDraw(pack: LanguagePack, opts: MinigameOptions, pool: readonly WordItem[]): RoundDraw {
  const draw = drawOrder(pool);
  let board: MatchBoard | null = null;
  let dealt = 0;
  return {
    next: () => {
      if (!board || board.locked.length >= board.pairs.length) board = dealBoard(pack, opts, draw, pool.length, String(++dealt));
      return boardRound(pack, opts, board);
    },
    settle: (round, reason) => {
      if (!board) return;
      if (reason === "correct") board = { ...board, locked: [...board.locked, round.itemId] };
      // The fuse ran out: the board ends, whatever is left on it.
      if (reason === "timeout") board = null;
    },
    workIn: (missedItemIds) => {
      const ids = new Set(missedItemIds);
      draw.workIn((w) => ids.has(w.id));
    },
  };
}
