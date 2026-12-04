import { DIFFICULTIES, MAX_TIER } from "../../config/game.ts";
import { buildChoiceRound } from "../../game/minigames/multiple-choice/multipleChoiceRounds.ts";
import {
  sampleSentenceRound,
  sentenceWords,
} from "../../game/minigames/sentence-building/sentenceBuildingRounds.ts";
import { HAS_CONTENT } from "../../game/minigames/shared/content.ts";
import type { MinigameId } from "../../game/minigames/shared/ids.ts";
import { type Difficulty, type LangText, langText } from "../../game/types.ts";
import { DEFAULT_INTERFACE_LANG } from "../../i18n/interfaceLang.ts";
import {
  askableGaps,
  askableWords,
  listPacks,
  wordsUpToTier,
} from "../../packs/index.ts";
import {
  GAP_MARKER,
  type LanguagePack,
  type WordItem,
} from "../../packs/types.ts";

/**
 * The public language page (`/learn/korean`): its address and everything it
 * shows, taken from the pack (ADR 0001). Samples are the pack's first
 * askable items, so the page is the same on every build.
 */

/** A language's slug: its English name in lower case, words joined by hyphens. */
export function learnSlug(languageName: string): string {
  return languageName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const learnPath = (languageName: string) =>
  `/learn/${learnSlug(languageName)}`;

/**
 * Whether a pack gets a language page: only packs learned from English, as
 * the pages are in English and a reverse pack's page would clash with an
 * English pack's (`/learn/english`).
 */
export const isLearnPack = (pack: { base: { code: string } }) =>
  pack.base.code === DEFAULT_INTERFACE_LANG;

/** The packs with a language page, in registry order. */
export const learnPacks = () => listPacks().filter(isLearnPack);

/** Every language page, in registry order. */
export const learnPaths = () =>
  learnPacks().map((p) => learnPath(p.target.name));

/** The pack whose page this slug names, or null for none. */
export function packIdForSlug(slug: string): string | null {
  return (
    learnPacks().find((p) => learnSlug(p.target.name) === slug)?.id ?? null
  );
}

/** A word and its meaning, each tagged with its language. */
export interface WordSample {
  /** The word's item id: two words can share a spelling. */
  id: string;
  word: LangText;
  meaning: LangText;
}

/** One real item per minigame card, shaped as the card draws it. */
export type GameSample =
  | ({ id: "word-strike" } & Omit<WordSample, "id">)
  | { id: "gap-guard"; before: LangText; answer: LangText; after: LangText }
  /** The meanings on offer for one word, the right one first. */
  | { id: "multiple-choice"; options: LangText[] }
  /** Three pairs as six tiles; the first word and its meaning are shown picked. */
  | { id: "matching-pairs"; tiles: { text: LangText; picked: boolean }[] }
  /** A sentence's words in order; the last is shown still to place. */
  | { id: "sentence-building"; words: LangText[] };

export interface DifficultySample {
  difficulty: Difficulty;
  /** Words a duel at this difficulty draws: this tier and every easier one. */
  count: number;
  /** The first words new at this difficulty. */
  samples: WordSample[];
}

/**
 * The minigames the page shows. Not Listening: it needs a voice on the
 * player's device, which a page built on the server can't know. Not Typing
 * race either, which has no board for this page yet.
 */
type CardId = Exclude<MinigameId, "listening" | "typing-race">;

/** The minigame cards' order, as on the agreed board: the word games, then the sentence ones. */
const CARD_ORDER: readonly CardId[] = [
  "word-strike",
  "gap-guard",
  "multiple-choice",
  "matching-pairs",
  "sentence-building",
];

const SAMPLE_WORDS = 4;
const SAMPLE_GRAMMAR = 5;

function wordSample(pack: LanguagePack, w: WordItem): WordSample {
  return {
    id: w.id,
    word: langText(pack.meta.target, w.target),
    meaning: langText(pack.meta.base, w.base[0]),
  };
}

function gameSample(pack: LanguagePack, id: CardId): GameSample {
  const { target, base } = pack.meta;
  const words = askableWords(pack);

  switch (id) {
    case "word-strike":
      return { ...wordSample(pack, words[0]), id };

    case "gap-guard": {
      const gap = askableGaps(pack)[0];
      const [before, after = ""] = gap.sentence.split(GAP_MARKER);

      return {
        id,
        before: langText(target, before),
        answer: langText(target, gap.answer),
        after: langText(target, after),
      };
    }

    case "multiple-choice": {
      const round = buildChoiceRound(pack, words[0], "toBase", false);

      return {
        id,
        options: (round.options ?? []).map((o) => langText(base, o)),
      };
    }

    case "matching-pairs": {
      const [a, b, c] = words.slice(0, 3).map((w) => wordSample(pack, w));
      const tile = (text: LangText, picked = false) => ({ text, picked });

      return {
        id,
        tiles: [
          tile(a.word, true),
          tile(b.meaning),
          tile(c.word),
          tile(c.meaning),
          tile(b.word),
          tile(a.meaning, true),
        ],
      };
    }

    case "sentence-building": {
      const sentence = sampleSentenceRound(pack).reveal.text;

      return {
        id,
        words: sentenceWords(sentence).map((w) => langText(target, w)),
      };
    }
  }
}

/** Everything the page shows for this pack. */
export function learnContent(pack: LanguagePack) {
  const words = askableWords(pack);
  const grammar = pack.grammar.filter((g) => !g.retired);
  const games = CARD_ORDER.filter((id) => HAS_CONTENT[id](pack)).map((id) =>
    gameSample(pack, id),
  );

  return {
    counts: {
      words: words.length,
      sentences: askableGaps(pack).length,
      grammar: grammar.length,
    },
    games,
    difficulties: DIFFICULTIES.map((difficulty): DifficultySample => ({
      difficulty,
      count: wordsUpToTier(pack, MAX_TIER[difficulty]).length,
      samples: words
        .filter((w) => w.tier === MAX_TIER[difficulty])
        .slice(0, SAMPLE_WORDS)
        .map((w) => wordSample(pack, w)),
    })),
    grammar: grammar.slice(0, SAMPLE_GRAMMAR).map((g) => ({
      id: g.id,
      form: langText(pack.meta.target, g.target),
      meaning: langText(pack.meta.base, g.base),
    })),
  };
}

export type LearnContent = ReturnType<typeof learnContent>;
