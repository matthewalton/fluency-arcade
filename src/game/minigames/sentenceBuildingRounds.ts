/**
 * Sentence building's rounds: plain functions with no React, so they can be
 * tested with `node --test`. Relative imports keep it loadable there.
 */
import { MAX_TIER, RULES } from "../../config/game.ts";
import { strings } from "../../i18n/strings.ts";
import { shuffle } from "../../lib/random.ts";
import { askableGaps, gapsUpToTier, itemTier } from "../../packs/index.ts";
import {
  GAP_MARKER,
  type GapPrompt,
  type LanguagePack,
} from "../../packs/types.ts";
import {
  type Difficulty,
  langText,
  type MinigameOptions,
  type Round,
  type RoundDraw,
} from "../types.ts";
import {
  gapsByItem,
  startGapDraw,
  startGapPracticeDraw,
} from "./gapGuardRounds.ts";

/** The words of a sentence, split on spaces; punctuation stays on its word. */
export const sentenceWords = (sentence: string): string[] =>
  sentence.split(" ").filter(Boolean);

/** The gap sentence with its blank filled by the answer. */
export const fullSentence = (gap: GapPrompt): string =>
  gap.sentence.replace(GAP_MARKER, gap.answer);

/** Whether the gap's sentence has few enough words to build quickly and few enough tiles to fit a phone. */
export function isBuildable(gap: GapPrompt): boolean {
  const { min, max } = RULES.sentenceWords;
  const count = sentenceWords(fullSentence(gap)).length;

  return count >= min && count <= max;
}

/** The sentences the pack can ask. */
export const buildableGaps = (pack: LanguagePack): GapPrompt[] =>
  askableGaps(pack).filter(isBuildable);

/** The buildable sentences whose tested item is within the difficulty. */
export const sentencePool = (
  pack: LanguagePack,
  difficulty: Difficulty,
): GapPrompt[] => gapsUpToTier(pack, MAX_TIER[difficulty]).filter(isBuildable);

/** The buildable sentences for each item they test. */
export const sentencesByItem = (pack: LanguagePack): Map<string, GapPrompt[]> =>
  gapsByItem(buildableGaps(pack));

/** The sentence the placed tiles spell: the tiles at these indices, in this order, joined by spaces. */
export const builtSentence = (
  tiles: readonly string[],
  placed: readonly number[],
): string => placed.map((i) => tiles[i]).join(" ");

/** The words shuffled so they don't already read as the sentence, unless every order does (all words alike). */
export function shuffleTiles(words: readonly string[]): string[] {
  if (new Set(words).size < 2) {
    return words.slice();
  }

  let tiles = shuffle(words);

  while (tiles.every((word, i) => word === words[i])) {
    tiles = shuffle(words);
  }

  return tiles;
}

/**
 * A gap sentence as a round: the base-language line as the prompt, the target
 * sentence's words as tiles in `options`, and the sentence as the one accepted
 * answer. Any order that spells the sentence is right, so identical words are
 * interchangeable. A duel shuffles the tiles; the preview keeps them in order.
 */
export function buildSentenceRound(
  pack: LanguagePack,
  gap: GapPrompt,
  random: boolean,
): Round {
  const { target, base } = pack.meta;
  const sentence = fullSentence(gap);
  const words = sentenceWords(sentence);

  return {
    itemId: gap.tests,
    promptId: gap.id,
    promptKind: "gap",
    tier: itemTier(pack, gap.tests),
    hint: strings.hintBuildSentence,
    prompt: langText(base, gap.translation),
    accepted: [sentence],
    reveal: langText(target, sentence),
    answerLang: { code: target.code, dir: target.dir },
    options: random ? shuffleTiles(words) : words,
  };
}

/** The pack's shortest buildable sentence in its own order, so the preview and how-to tiles fit their small boxes. */
export const sampleSentenceRound = (pack: LanguagePack): Round =>
  buildSentenceRound(
    pack,
    buildableGaps(pack).reduce((a, b) =>
      fullSentence(b).length < fullSentence(a).length ? b : a,
    ),
    false,
  );

/** The buildable sentences in the difficulty's tiers, in a shuffled draw order; missed items are worked in early. */
export const startSentenceDraw = (
  pack: LanguagePack,
  opts: MinigameOptions,
): RoundDraw =>
  startGapDraw(sentencePool(pack, opts.difficulty), (gap) =>
    buildSentenceRound(pack, gap, true),
  );

/** A practice duel deals the missed items, each as one of its sentences. */
export const startSentencePracticeDraw = (
  pack: LanguagePack,
  itemIds: readonly string[],
): RoundDraw =>
  startGapPracticeDraw(sentencesByItem(pack), itemIds, (gap) =>
    buildSentenceRound(pack, gap, true),
  );
