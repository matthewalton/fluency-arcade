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

/** The punctuation that opens and ends a sentence, e.g. "¿" and "?"; empty where there is none. */
function edgePunctuation(sentence: string): { start: string; end: string } {
  const trimmed = sentence.trim();
  const start = /^\p{P}*/u.exec(trimmed)?.[0] ?? "";
  const end = /\p{P}*$/u.exec(trimmed.slice(start.length))?.[0] ?? "";

  return { start, end };
}

/** Whether two sentences open and end with the same punctuation. */
function sameEdges(a: string, b: string): boolean {
  const [x, y] = [edgePunctuation(a), edgePunctuation(b)];

  return x.start === y.start && x.end === y.end;
}

/**
 * A sentence's words compared without case and without the opening and final
 * punctuation, so an order's words line up with the main sentence's tiles.
 */
function bareWords(sentence: string): string[] {
  const words = sentenceWords(sentence);
  const { start, end } = edgePunctuation(sentence);
  const last = words.length - 1;

  return words.map((w, i) => {
    const from = i === 0 ? start.length : 0;
    const to = i === last ? w.length - end.length : w.length;

    return w.slice(from, Math.max(from, to)).toLowerCase();
  });
}

/**
 * An `orders` entry as the main sentence's tiles spell it: each of its words
 * swapped for the tile it is, so opening and final punctuation stay on their
 * tiles ("Ptaki śpiewają rano." for "Rano śpiewają ptaki." is "ptaki.
 * śpiewają Rano"). Undefined if the entry's words aren't exactly the tiles.
 */
function spelledByTiles(gap: GapPrompt, entry: string): string | undefined {
  const sentence = fullSentence(gap);
  const tiles = sentenceWords(sentence);
  const keys = bareWords(sentence);
  const used = new Set<number>();
  const spelled: string[] = [];

  for (const word of bareWords(entry)) {
    const i = keys.findIndex((k, j) => k === word && !used.has(j));

    if (i === -1) {
      return undefined;
    }

    used.add(i);
    spelled.push(tiles[i]);
  }

  return used.size === tiles.length ? spelled.join(" ") : undefined;
}

/** The gap's other orders, each as written and as the tiles spell it; entries that don't fit the tiles are left out (`pnpm check:packs` flags them). */
const otherOrders = (gap: GapPrompt): { written: string; built: string }[] =>
  (gap.orders ?? []).flatMap((written) => {
    const built = spelledByTiles(gap, written);

    return built === undefined ? [] : [{ written, built }];
  });

/** The `orders` entry these placed tiles spell, as it is written, for showing a right answer in another order; undefined for the main order or no listed one. */
export const writtenOrder = (
  gap: GapPrompt,
  built: string,
): string | undefined =>
  otherOrders(gap).find((o) => o.built === built)?.written;

/** What is wrong with the gap's `orders`, one line each; empty when they're fine. */
export function orderProblems(gap: GapPrompt): string[] {
  const sentence = fullSentence(gap);
  const seen = new Set([sentence]);
  const problems: string[] = [];

  for (const entry of gap.orders ?? []) {
    const built = spelledByTiles(gap, entry);

    if (built === undefined) {
      problems.push(
        `order "${entry}" doesn't use exactly the words of "${sentence}"`,
      );
    } else if (!sameEdges(entry, sentence)) {
      problems.push(`order "${entry}" doesn't open and end like "${sentence}"`);
    } else if (seen.has(built)) {
      problems.push(`order "${entry}" repeats the sentence or another order`);
    }

    if (built !== undefined) {
      seen.add(built);
    }
  }

  return problems;
}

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
 * sentence's words as tiles in `options`, and the sentence and its other
 * listed orders as the accepted answers, as the tiles spell them. Any order
 * of tiles that spells one is right, so identical words are interchangeable.
 * A duel shuffles the tiles; the preview keeps them in order.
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
    accepted: [sentence, ...otherOrders(gap).map((o) => o.built)],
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
