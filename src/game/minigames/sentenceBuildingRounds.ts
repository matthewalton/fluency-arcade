/**
 * Sentence building's rounds: plain functions with no React, so they can be
 * tested with `node --test`. Relative imports keep it loadable there.
 */
import { MAX_TIER, RULES } from "../../config/game.ts";
import { strings } from "../../i18n/strings.ts";
import { rankOrder, shuffle } from "../../lib/random.ts";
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
function edgePunctuation(sentence: string): {
  start: string;
  end: string;
} {
  const trimmed = sentence.trim();
  const start = /^\p{P}*/u.exec(trimmed)?.[0] ?? "";
  const end = /\p{P}*$/u.exec(trimmed.slice(start.length))?.[0] ?? "";

  return { start, end };
}

/** The word with its first letter lower-case. */
const lowerFirst = (word: string): string =>
  word.replace(/^./u, (c) => c.toLowerCase());

/** A sentence's words without its opening and final punctuation. */
function wordsInside(sentence: string): string[] {
  const words = sentenceWords(sentence);
  const { start, end } = edgePunctuation(sentence);
  const last = words.length - 1;

  return words.map((w, i) => {
    const from = i === 0 ? start.length : 0;
    const to = i === last ? w.length - end.length : w.length;

    return w.slice(from, Math.max(from, to));
  });
}

/**
 * The gap's tiles in sentence order: bare words, so neither the final
 * punctuation nor a capital gives the last or first word away. The board adds
 * them back. The first word keeps its capital only where `keepCapital` says
 * the sentence starts with a name.
 */
function sentenceTiles(gap: GapPrompt): string[] {
  const [first = "", ...rest] = wordsInside(fullSentence(gap));

  return [gap.keepCapital ? first : lowerFirst(first), ...rest];
}

/** Whether two sentences open and end with the same punctuation. */
function sameEdges(a: string, b: string): boolean {
  const [x, y] = [edgePunctuation(a), edgePunctuation(b)];

  return x.start === y.start && x.end === y.end;
}

/**
 * Whether an `orders` entry is made of exactly the gap's tiles, the first
 * word matched without its first letter's case, since the board capitalises
 * whichever word comes first. The first word is matched last, so it can't
 * take a tile another word needs exactly.
 */
function usesTheTiles(gap: GapPrompt, entry: string): boolean {
  const left = sentenceTiles(gap);
  const [first = "", ...rest] = wordsInside(entry);
  const take = (match: (tile: string) => boolean) => {
    const i = left.findIndex(match);

    return i !== -1 && left.splice(i, 1).length === 1;
  };

  return (
    rest.length + 1 === left.length &&
    rest.every((w) => take((t) => t === w)) &&
    take((t) => lowerFirst(t) === lowerFirst(first))
  );
}

/** The words a sentence is built from in its order, the first letter without case: two sentences alike in this are the same build. */
const buildKey = (sentence: string): string => {
  const [first = "", ...rest] = wordsInside(sentence);

  return [lowerFirst(first), ...rest].join(" ");
};

/** What is wrong with the gap's `keepCapital` and `orders`, one line each; empty when they're fine. */
export function sentenceProblems(gap: GapPrompt): string[] {
  const sentence = fullSentence(gap);
  const seen = new Set([buildKey(sentence)]);
  const problems: string[] = [];

  if (gap.keepCapital && !/^\p{Lu}/u.test(wordsInside(sentence)[0] ?? "")) {
    problems.push(
      `keepCapital is set but "${sentence}" doesn't start with a capital`,
    );
  }

  for (const entry of gap.orders ?? []) {
    const fits = usesTheTiles(gap, entry);

    if (!fits) {
      problems.push(
        `order "${entry}" doesn't use exactly the words of "${sentence}"`,
      );
    } else if (!sameEdges(entry, sentence)) {
      problems.push(`order "${entry}" doesn't open and end like "${sentence}"`);
    } else if (seen.has(buildKey(entry))) {
      problems.push(`order "${entry}" repeats the sentence or another order`);
    }

    if (fits) {
      seen.add(buildKey(entry));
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

/** The word with its first letter upper-case, as the board shows the word placed first. */
const capitalised = (word: string): string =>
  word.replace(/^./u, (c) => c.toUpperCase());

/** A round with no edge punctuation around its words. */
export const NO_EDGES = { start: "", end: "" };

/** The placed words as the board shows them: the tiles at these indices, in this order, the first capitalised. */
export const boardWords = (
  round: Pick<Round, "options">,
  placed: readonly number[],
): string[] => {
  const tiles = round.options ?? [];

  return placed.map((i, k) => (k === 0 ? capitalised(tiles[i]) : tiles[i]));
};

/**
 * The sentence on the board, which is what gets checked: the board's words
 * inside the sentence's opening and final punctuation.
 */
export function builtSentence(
  round: Pick<Round, "options" | "edges">,
  placed: readonly number[],
): string {
  const { start, end } = round.edges ?? NO_EDGES;

  return start + boardWords(round, placed).join(" ") + end;
}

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
 * sentence's bare words as tiles in `options`, and the sentence and its other
 * listed orders as the accepted answers. Any order of tiles whose board
 * sentence (`builtSentence`) reads as one is right, so identical words are
 * interchangeable.
 * A duel shuffles the tiles; the preview keeps them in order.
 */
export function buildSentenceRound(
  pack: LanguagePack,
  gap: GapPrompt,
  random: boolean,
): Round {
  const { target, base } = pack.meta;
  const sentence = fullSentence(gap);
  const words = sentenceTiles(gap);

  return {
    itemId: gap.tests,
    promptId: gap.id,
    promptKind: "gap",
    tier: itemTier(pack, gap.tests),
    hint: strings.hintBuildSentence,
    prompt: langText(base, gap.translation),
    accepted: [
      sentence,
      ...(gap.orders ?? []).filter((o) => usesTheTiles(gap, o)),
    ],
    reveal: langText(target, sentence),
    answerLang: {
      code: target.code,
      dir: target.dir,
      wordBreak: target.wordBreak,
    },
    options: random ? shuffleTiles(words) : words,
    edges: edgePunctuation(sentence),
  };
}

/**
 * A gap sentence as a versus round: the tiles sorted by the round's rank, so
 * both players get them in the same place, and moved one place round if that
 * reads as the sentence (unless every order does: all words alike).
 */
export function rankedSentenceRound(
  pack: LanguagePack,
  gap: GapPrompt,
  rank: (word: string) => string,
): Round {
  const words = sentenceTiles(gap);
  const tiles = rankOrder(words, rank);
  const inOrder = tiles.every((word, i) => word === words[i]);

  return {
    ...buildSentenceRound(pack, gap, false),
    options: inOrder ? [...tiles.slice(1), ...tiles.slice(0, 1)] : tiles,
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
