/**
 * Sentence building's rounds: plain functions with no React, so they can be
 * tested with `node --test`. Relative imports keep it loadable there.
 */
import { MAX_TIER, RULES } from "../../../config/game.ts";
import { rankOrder, shuffle } from "../../../lib/random.ts";
import { askableGaps, gapsUpToTier, itemTier } from "../../../packs/index.ts";
import {
  GAP_MARKER,
  type GapPrompt,
  type LanguagePack,
} from "../../../packs/types.ts";
import {
  answerLang,
  type Difficulty,
  langText,
  type MinigameOptions,
  type Round,
  type RoundDraw,
  type RoundRules,
} from "../../types.ts";
import {
  gapsByItem,
  startGapDraw,
  startGapPracticeDraw,
} from "../gap-guard/gapGuardRounds.ts";

/** A sentence's words, split on spaces; punctuation stays on its word. */
const splitOnSpaces = (sentence: string): string[] =>
  sentence.split(" ").filter(Boolean);

/** The gap sentence with its blank filled by the answer. */
export const fullSentence = (gap: GapPrompt): string =>
  gap.sentence.replace(GAP_MARKER, gap.answer);

/** The filled sentence's words: its `tiles` where it lists them, otherwise split on spaces; punctuation stays on its word. */
export const sentenceWords = (gap: GapPrompt): string[] =>
  gap.tiles ?? splitOnSpaces(fullSentence(gap));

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

/** A sentence's space-split words without its opening and final punctuation. */
function wordsInside(sentence: string): string[] {
  const words = splitOnSpaces(sentence);
  const { start, end } = edgePunctuation(sentence);
  const last = words.length - 1;

  return words.map((w, i) => {
    const from = i === 0 ? start.length : 0;
    const to = i === last ? w.length - end.length : w.length;

    return w.slice(from, Math.max(from, to));
  });
}

/**
 * Tiles with `start` characters cut from the front and `end` from the back,
 * so edge punctuation goes even where it is a tile of its own; a tile left
 * empty is dropped.
 */
function trimEdges(
  words: readonly string[],
  { start, end }: { start: string; end: string },
): string[] {
  const out = words.slice();
  let [front, back] = [start.length, end.length];

  while (front > 0 && out.length > 0) {
    const word = out[0];

    out[0] = word.slice(front);
    front -= word.length - out[0].length;

    if (!out[0]) {
      out.shift();
    }
  }

  while (back > 0 && out.length > 0) {
    const word = out[out.length - 1];

    out[out.length - 1] = word.slice(0, Math.max(0, word.length - back));
    back -= word.length - out[out.length - 1].length;

    if (!out[out.length - 1]) {
      out.pop();
    }
  }

  return out;
}

/** The gap's words without the sentence's opening and final punctuation. */
const insideWords = (gap: GapPrompt): string[] =>
  gap.tiles
    ? trimEdges(gap.tiles, edgePunctuation(fullSentence(gap)))
    : wordsInside(fullSentence(gap));

/** `text` split into all of `tiles`, each used once, in some order; null when it can't be. */
function splitInto(text: string, tiles: readonly string[]): string[] | null {
  if (!text || tiles.length === 0) {
    return text || tiles.length > 0 ? null : [];
  }

  for (const [i, tile] of tiles.entries()) {
    const rest = text.startsWith(tile)
      ? splitInto(text.slice(tile.length), tiles.toSpliced(i, 1))
      : null;

    if (rest) {
      return [tile, ...rest];
    }
  }

  return null;
}

/**
 * An `orders` entry's words without its opening and final punctuation: split
 * on spaces, or into the gap's tiles where it lists them (null when it can't
 * be).
 */
function entryWords(gap: GapPrompt, entry: string): string[] | null {
  if (!gap.tiles) {
    return wordsInside(entry);
  }

  const edges = edgePunctuation(entry);
  const trimmed = entry.trim();
  const inside = trimmed.slice(
    edges.start.length,
    trimmed.length - edges.end.length,
  );

  return splitInto(inside, insideWords(gap));
}

/**
 * The gap's tiles in sentence order: bare words, so neither the final
 * punctuation nor a capital gives the last or first word away. The board adds
 * them back. The first word keeps its capital only where `keepCapital` says
 * the sentence starts with a name.
 */
function sentenceTiles(gap: GapPrompt): string[] {
  const [first = "", ...rest] = insideWords(gap);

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
  const words = entryWords(gap, entry);

  if (!words) {
    return false;
  }

  const [first = "", ...rest] = words;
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
const buildKey = (gap: GapPrompt, sentence: string): string => {
  const [first = "", ...rest] = entryWords(gap, sentence) ?? [];

  return [lowerFirst(first), ...rest].join(" ");
};

/** What is wrong with the gap's `keepCapital` and `orders`, one line each; empty when they're fine. */
export function sentenceProblems(gap: GapPrompt): string[] {
  const sentence = fullSentence(gap);
  const seen = new Set([buildKey(gap, sentence)]);
  const problems: string[] = [];

  if (gap.tiles && gap.tiles.join("") !== sentence) {
    problems.push(`tiles don't join to "${sentence}"`);
  }

  if (gap.keepCapital && !/^\p{Lu}/u.test(insideWords(gap)[0] ?? "")) {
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
    } else if (seen.has(buildKey(gap, entry))) {
      problems.push(`order "${entry}" repeats the sentence or another order`);
    }

    if (fits) {
      seen.add(buildKey(gap, entry));
    }
  }

  return problems;
}

/** Whether the gap's sentence has few enough words to build quickly and few enough tiles to fit a phone. */
export function isBuildable(gap: GapPrompt): boolean {
  const { min, max } = RULES.sentenceWords;
  const count = gap.tiles
    ? insideWords(gap).length
    : splitOnSpaces(fullSentence(gap)).length;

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
  round: Pick<Round, "options" | "edges" | "joined">,
  placed: readonly number[],
): string {
  const { start, end } = round.edges ?? NO_EDGES;

  return start + boardWords(round, placed).join(round.joined ? "" : " ") + end;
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
    prompt: langText(base, gap.translation),
    accepted: [
      sentence,
      ...(gap.orders ?? []).filter((o) => usesTheTiles(gap, o)),
    ],
    reveal: langText(target, sentence),
    answerLang: answerLang(target),
    options: random ? shuffleTiles(words) : words,
    edges: edgePunctuation(sentence),
    ...(gap.tiles && { joined: true }),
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

/** The pack's shortest buildable sentence, so the preview and how-to tiles fit their small boxes. */
export const sampleSentence = (pack: LanguagePack): GapPrompt =>
  buildableGaps(pack).reduce((a, b) =>
    fullSentence(b).length < fullSentence(a).length ? b : a,
  );

/** The sample sentence as a round, its tiles in its own order. */
export const sampleSentenceRound = (pack: LanguagePack): Round =>
  buildSentenceRound(pack, sampleSentence(pack), false);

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

/** Sentence building's rules, the same in every app: its sample round and its draw. */
export const sentenceBuildingRules: RoundRules = {
  id: "sentence-building",
  sampleRound: (pack) => sampleSentenceRound(pack),
  startDraw: startSentenceDraw,
  startPracticeDraw: (pack, _opts, itemIds) =>
    startSentencePracticeDraw(pack, itemIds),
};
