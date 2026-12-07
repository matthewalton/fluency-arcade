/**
 * Typing race's text: the pieces a run deals (a word item, or a gap sentence
 * with its gap filled in) and their shuffled draw order. Plain functions
 * with no React; relative imports keep it loadable by `node --test`.
 */
import { MAX_TIER, type RACE_TEXTS } from "../../../config/game.ts";
import { withoutClarifier } from "../../../lib/matching.ts";
import { drawOrder } from "../../../lib/random.ts";
import { askableWords, wordsUpToTier } from "../../../packs/index.ts";
import type {
  GapPrompt,
  LanguagePack,
  WordItem,
} from "../../../packs/types.ts";
import type { Difficulty } from "../../types.ts";
import { gapPool } from "../gap-guard/gapGuardRounds.ts";
import { fullSentence } from "../sentence-building/sentenceBuildingRounds.ts";

/** WORDS or SENTENCES, picked before START (in versus, with the room's settings). */
export type RaceText = (typeof RACE_TEXTS)[number];

/** One dealt piece of text: a word item's target form (without its context), or a gap sentence filled in. */
export interface RacePiece {
  /** The item it counts under in word history. */
  itemId: string;
  /** The word's id, or the gap sentence's. */
  promptId: string;
  /** Its words as shown, split on spaces; a piece is finished with its last one. */
  words: string[];
  /** A sentence's meaning in the base language; absent for a word, whose meaning is its item's. */
  translation?: string;
}

/**
 * Text split into the words typed one by one. Any space splits, a no-break
 * one too (French's before ? and !), since a keyboard types it as Space.
 */
const typedWords = (text: string): string[] =>
  text.split(/\s+/u).filter(Boolean);

export const wordPiece = (word: WordItem): RacePiece => ({
  itemId: word.id,
  promptId: word.id,
  words: typedWords(withoutClarifier(word.target)),
});

export const gapPiece = (gap: GapPrompt): RacePiece => ({
  itemId: gap.tests,
  promptId: gap.id,
  words: typedWords(fullSentence(gap)),
  translation: gap.translation,
});

/**
 * Everything the run can deal for this text and difficulty. A difficulty
 * with no sentences deals every word instead, so a run never has nothing to
 * type (`hasContent` asks for words).
 */
export function racePool(
  pack: LanguagePack,
  text: RaceText,
  difficulty: Difficulty,
): RacePiece[] {
  const pool =
    text === "words"
      ? wordsUpToTier(pack, MAX_TIER[difficulty]).map(wordPiece)
      : gapPool(pack, difficulty).map(gapPiece);

  return pool.length > 0 ? pool : askableWords(pack).map(wordPiece);
}

/** A run's draw order: shuffled, refilled endlessly, never the same piece twice in a row. */
export interface RaceDraw {
  next: () => RacePiece;
  /** Works these missed items (ids) in early from now on (ADR 0010). */
  workIn: (missedItemIds: readonly string[]) => void;
}

export function startRaceDraw(pool: readonly RacePiece[]): RaceDraw {
  const draw = drawOrder(pool);

  return {
    next: draw.next,
    workIn: (missedItemIds) => {
      const missed = new Set(missedItemIds);

      // Missed pieces come early in any order: Typing race has no due cards.
      draw.workIn((piece) => (missed.has(piece.itemId) ? 0 : undefined));
    },
  };
}

/** Pieces dealt from the draw until they hold at least `words` words. */
export function dealAhead(draw: RaceDraw, words: number): RacePiece[] {
  const pieces: RacePiece[] = [];
  let count = 0;

  while (count < words) {
    const piece = draw.next();

    pieces.push(piece);
    count += piece.words.length;
  }

  return pieces;
}
