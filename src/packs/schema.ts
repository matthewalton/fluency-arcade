/**
 * Language pack schemas (ADR 0007). The TypeScript types in `./types.ts` are
 * inferred from these, and `pnpm check:packs` validates every pack with them.
 *
 * Pack content is **items** (what is learned: words, grammar points) and
 * **prompts** (one way of asking about an item: a gap sentence). Every entry
 * shares an envelope (`id`, `kind`, and `tests` on prompts) with a payload
 * per kind. Ids are unique within the pack and never reused or changed; to
 * drop an entry, set `retired: true` instead of deleting it.
 *
 * Objects are strict, so an unknown or misspelt field fails the check.
 */
import { z } from "zod";

import { FLAG_GRID, isOnFlagGrid } from "./flag.ts";
import { GAP_MARKER } from "./types.ts";

const text = z.string().trim().min(1);

/** Stable id: no spaces, unique within the pack, never reused. */
const entryId = z.string().regex(/^\S+$/, "ids may not contain spaces");

const envelope = {
  id: entryId,
  /** Retired entries stay in the file so their id is never reused, but are never asked. */
  retired: z.boolean().optional(),
};

/** An item's tier, 1 (easiest) to 3 (ADR 0009). */
const tier = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const wordItemSchema = z.strictObject({
  ...envelope,
  kind: z.literal("word"),
  /**
   * Main target-language form (shown as the prompt). A word with more than one
   * meaning names the one meant in a clarifier, "bat (animal)", which is shown
   * but not typed or said.
   */
  target: text,
  /** Other accepted target-language spellings, if any. */
  targetAlt: z.array(text).min(1).optional(),
  /**
   * How the main form is read, e.g. "たべる" for "食べる" or "māo" (pinyin)
   * for "猫". Shown in small text under the word wherever
   * it appears, and accepted as an answer like the written form when it is in
   * the target's script (kana is, pinyin isn't). Omit it when the word is
   * written in that script already.
   */
  reading: text.optional(),
  /**
   * Accepted base-language answers; the first is the main one, shown as the
   * prompt. A meaning with several senses names its sense in a clarifier,
   * "to lose (an item)", which is shown but optional to type.
   */
  base: z.array(text).min(1),
  /** How hard the word is, 1 (easiest) to 3, from its source grade (ADR 0009). Difficulty picks which tiers a duel draws. */
  tier,
});

/** A grammar point that isn't a word, e.g. the object particle 을/를. */
export const grammarItemSchema = z.strictObject({
  ...envelope,
  kind: z.literal("grammar"),
  /** Target-language forms as shown to the player, e.g. "을/를". */
  target: text,
  /** Short base-language description, e.g. "object particle". */
  base: text,
  /** How hard the grammar point is, 1 (easiest) to 3, set by hand in course order (ADR 0009). */
  tier,
});

export const gapPromptSchema = z
  .strictObject({
    ...envelope,
    kind: z.literal("gap"),
    /** Id of the one item this prompt tests. */
    tests: entryId,
    /** Target-language sentence containing exactly one GAP_MARKER. */
    sentence: text.refine((s) => s.split(GAP_MARKER).length === 2, {
      message: `must contain exactly one ${GAP_MARKER}`,
    }),
    /** Base-language translation. */
    translation: text,
    answer: text,
    /** Exactly three answer options including the correct one (the 1, 2, 3 keys and the how-to assume three). */
    options: z.array(text).length(3),
    /**
     * Other word orders Sentence building also accepts: full sentences (the
     * gap filled) with exactly the same words, capitals and opening and
     * final punctuation following the main sentence. Listed by hand; `pnpm
     * check:packs` checks them (`sentenceProblems`).
     */
    orders: z.array(text).optional(),
    /**
     * The filled sentence split into word tiles by hand, for a sentence
     * written without spaces: Sentence building deals these instead of
     * splitting on spaces, and joins them without spaces. Punctuation stays
     * on its tile. `pnpm check:packs` checks they join to the sentence and
     * that each order is made of them (`sentenceProblems`).
     */
    tiles: z.array(text).min(1).optional(),
    /**
     * The sentence starts with a name ("Ana come…"), so Sentence building's
     * first tile keeps its capital; without it the tile is lower-case, so the
     * capital doesn't give the first word away.
     */
    keepCapital: z.literal(true).optional(),
  })
  .refine((g) => g.options.includes(g.answer), {
    message: "answer must be one of the options",
    path: ["answer"],
  })
  .refine((g) => new Set(g.options).size === g.options.length, {
    message: "options must be different",
    path: ["options"],
  });

const languageInfoSchema = z.strictObject({
  /** Display name in the interface language, e.g. "Korean". */
  name: text,
  /** The language's name for itself, e.g. "한국어". Shown on the direction toggle. */
  nativeName: text,
  /** BCP-47 code, e.g. "ko". */
  code: text,
  dir: z.enum(["ltr", "rtl"]),
  /**
   * The script the language is typed in. Any script but "latin" needs a
   * keyboard of its own: an answer typed with none of its letters isn't sent,
   * and the first typing game shows how to add the keyboard.
   */
  script: z.enum(["latin", "hangul", "japanese", "han"]),
  /**
   * The keyboard's name in each phone's add-keyboard list, where it isn't
   * just `name`, e.g. "Japanese > Kana or Romaji" on an iPhone. Shown in the
   * one-time keyboard tip.
   */
  keyboards: z
    .strictObject({ iphone: text.optional(), android: text.optional() })
    .optional(),
  /**
   * CSS `word-break` for prompts in this language. Korean wants "keep-all"
   * (wrap at spaces); Japanese/Chinese want "normal". Defaults to "normal".
   */
  wordBreak: z.enum(["normal", "keep-all", "break-all"]).optional(),
  /**
   * Listening: device voices that speak this language well, best first:
   * Apple's ("Yuna"; its Premium and Enhanced versions count as it), Windows'
   * ("SunHi", inside "Microsoft SunHi Online (Natural) - Korean") and Google's.
   * A voice matches when its name contains `name`. Each word is said by the
   * best female or the best male one, at random. The game takes another voice
   * of the language when none is installed.
   */
  voices: z
    .array(z.strictObject({ name: text, gender: z.enum(["female", "male"]) }))
    .min(1)
    .optional(),
});

/** A CSS percentage, e.g. "118.21%". */
const percent = z.string().regex(/^\d+(\.\d+)?%$/);

const fontSpecSchema = z.strictObject({
  /** CSS font-family name, e.g. "Jua". */
  family: text,
  /** Google Fonts family name to load; omit if the font is local/system. */
  google: text.optional(),
  /** Generic fallback, e.g. "sans-serif". */
  fallback: text,
  /**
   * Local fonts resized to this font's metrics (CSS `@font-face`
   * descriptors), shown while a Google font loads so text doesn't move when
   * it arrives: one face per script, e.g. Arial for Latin and a system
   * Korean font for Hangul. `sizeAdjust` makes the pack's words as wide as
   * in the font (measured in the browser over a sample of words), and each
   * override is the font's metric divided by it, so lines keep their height.
   */
  fallbackFaces: z
    .array(
      z.strictObject({
        /** The local fonts to resize, tried in turn, e.g. ["Arial"]. */
        local: z.array(text).min(1),
        /** The characters this face draws, e.g. "U+AC00-D7AF"; omit for every character. */
        unicodeRange: z
          .string()
          .regex(
            /^U\+[0-9A-F]{1,6}(-[0-9A-F]{1,6})?(, U\+[0-9A-F]{1,6}(-[0-9A-F]{1,6})?)*$/,
          )
          .optional(),
        sizeAdjust: percent,
        ascentOverride: percent,
        descentOverride: percent,
        lineGapOverride: percent,
      }),
    )
    .min(1)
    .optional(),
});

const flagColourSchema = z.strictObject({
  fill: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "fill must be a #RRGGBB colour"),
  rects: z
    .array(
      z.tuple([z.int(), z.int(), z.int(), z.int()]).refine(isOnFlagGrid, {
        message: `must have a size and lie on the ${FLAG_GRID.width} × ${FLAG_GRID.height} grid`,
      }),
    )
    .min(1),
});

const creditSchema = z.strictObject({
  name: text,
  author: text,
  url: z.url(),
  licence: text,
  /** How the source was used in this pack. */
  usage: text,
});

export const packMetaSchema = z.strictObject({
  id: text,
  /** Attribution for third-party data used in the pack. */
  credits: z.array(creditSchema).optional(),
  /** The language being learned. */
  target: languageInfoSchema,
  /** The language the learner already knows. */
  base: languageInfoSchema,
  /**
   * On the language step, in place of the target language's name: who the
   * pack is for, in the base language, e.g. "한국어 사용자용". Set when the
   * base isn't the default interface language, so the tile isn't taken for
   * the pack that teaches the base language.
   */
  audience: text.optional(),
  /**
   * The language step's flag (`./flag.ts`): one entry per colour, its
   * rectangles as `[x, y, width, height]` on the 24 × 16 grid, drawn in order.
   * A language shows the flag of its best-known country.
   */
  flag: z.array(flagColourSchema).min(1),
  fonts: z.strictObject({
    /**
     * Every target- and base-language word: prompts, answers, choices and
     * language names. Smooth and rounded, never pixelated, and covering both
     * scripts. Interface text uses the pixel font instead.
     */
    words: fontSpecSchema,
  }),
});

const feedbackPhrasesSchema = z.strictObject({
  /** Shown on a right answer, e.g. "맞아요!". */
  correct: text,
  /** Shown on the comeback band, when an item last missed is answered right. */
  comeback: text.optional(),
  /** Shown on the stage-clear banner. */
  stageClear: text.optional(),
  /** Shown on the game-over banner. */
  gameOver: text.optional(),
});

export const matchingSettingsSchema = z
  .strictObject({
    /** Unicode normalisation form applied before comparison. Default "NFC". */
    normalization: z.enum(["NFC", "NFKC"]).optional(),
    /** Default true. */
    caseInsensitive: z.boolean().optional(),
    /** Strip combining accents (é → e). Default false. */
    ignoreDiacritics: z.boolean().optional(),
    /**
     * Letters typed as another letter when diacritics are optional, keyed by
     * BCP-47 code of the answer language, e.g. { "pl": { "ł": "l" } } so
     * "chlopiec" matches "chłopiec". For letters with no combining mark to
     * strip; ignored unless `ignoreDiacritics` is on. The upper case folds too.
     */
    foldLetters: z
      .record(z.string(), z.record(z.string().length(1), z.string().min(1)))
      .optional(),
    /** Ignore punctuation characters. Default false. */
    ignorePunctuation: z.boolean().optional(),
    /**
     * Leading words to ignore, keyed by BCP-47 code of the answer language,
     * e.g. { "en": ["a", "an", "the"] } so "a cat" matches "cat".
     */
    ignoreLeadingWords: z.record(z.string(), z.array(text)).optional(),
    /**
     * Leading words that mark a verb or adjective, keyed like
     * `ignoreLeadingWords`, e.g. { "en": ["to be", "to", "be"] } so "eat",
     * "to eat", "big" and "be big" all match. They are ignored when checking an
     * answer, but kept when grouping words by prompt, so the verb "to sleep"
     * and the noun "sleep" stay different prompts.
     */
    ignoreWordClassMarkers: z.record(z.string(), z.array(text)).optional(),
    /**
     * Leading words that join the next word with an apostrophe instead of a
     * space, keyed like `ignoreLeadingWords`, e.g. { "fr": ["l'"] } so "l'eau",
     * "leau" and "eau" all match "l'eau". Can't be combined with
     * `ignorePunctuation`, which would strip the apostrophe first.
     */
    ignoreElidedWords: z
      .record(z.string(), z.array(text.endsWith("'")))
      .optional(),
  })
  .refine((m) => !(m.ignorePunctuation && m.ignoreElidedWords), {
    message:
      "ignoreElidedWords can't be combined with ignorePunctuation, which strips the apostrophe first",
    path: ["ignoreElidedWords"],
  });

/** One pack's files, as the registry and the check script see them. */
export const languagePackSchema = z.strictObject({
  meta: packMetaSchema,
  words: z.array(wordItemSchema),
  grammar: z.array(grammarItemSchema),
  gaps: z.array(gapPromptSchema),
  feedback: feedbackPhrasesSchema,
  matching: matchingSettingsSchema,
});

/**
 * A pack's optional word notes (`notes.json`): Stik's second sentence about a
 * word the player keeps missing. Server only, never in the pack shell; the
 * checks beyond shape are `noteProblems` in `./notes.ts`.
 */
export const wordNotesSchema = z.array(
  z.strictObject({ itemId: z.string(), note: z.string() }),
);
