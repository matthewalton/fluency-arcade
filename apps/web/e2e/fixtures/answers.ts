import { buildSentenceRound } from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { acceptedTargets } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import gaps from "@fluency-arcade/core/packs/es-en/gaps.json";
import grammar from "@fluency-arcade/core/packs/es-en/grammar.json";
import words from "@fluency-arcade/core/packs/es-en/words.json";
import {
  askableGaps,
  askableWords,
  getPackShell,
} from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { PACK } from "./guest";

/**
 * Right answers, looked up in the pack's data the way a player who knows the
 * words would answer, so a test can answer right without guessing. The
 * files are PACK's.
 */
const pack = {
  ...getPackShell(PACK),
  words,
  gaps,
  grammar,
} as LanguagePack;

/** The same multiset of words, in any order. */
const sameWords = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length &&
  [...a].sort().join("\n") === [...b].sort().join("\n");

/** The answer lookups for any pack's data (`loadPack`); PACK's are exported below. */
export function answersFor(pack: LanguagePack) {
  /** The meanings of a target-language word, as the pack writes them. */
  const meaningsOf = (target: string) =>
    askableWords(pack)
      .filter((w) => withoutClarifier(w.target) === withoutClarifier(target))
      .flatMap((w) => w.base);

  return {
    /** The pack's two languages' codes, as tiles carry them in `lang`. */
    LANGS: { target: pack.meta.target.code, base: pack.meta.base.code },

    /** A target-language answer the prompt (a meaning) accepts. */
    targetFor: (prompt: string) => {
      const answer = acceptedTargets(pack, prompt)[0];

      if (!answer) {
        throw new Error(
          `No word means "${prompt}" in ${pack.meta.target.name}`,
        );
      }

      return withoutClarifier(answer);
    },

    meaningsOf,

    /** Every answer a prompt takes: target words for a meaning, meanings for a target word. */
    answersTo: (prompt: string) => [
      ...acceptedTargets(pack, prompt).map(withoutClarifier),
      ...meaningsOf(prompt),
    ],

    /** Gap Guard: the pieces that fill the gap of a sentence with this translation (two sentences may share one, e.g. "The house is big."). */
    gapAnswers: (translation: string) =>
      askableGaps(pack)
        .filter((g) => g.translation === translation)
        .map((g) => g.answer),

    /**
     * Sentence building: the round's tiles in the sentence's order, as the
     * board shows them unshuffled. Two sentences may share a translation ("I
     * read a book." is "Yo leo un libro." and "Leo un libro."), so `shown`
     * (the tiles on the board) picks the one dealt.
     */
    sentenceWords: (translation: string, shown: readonly string[]) => {
      const words = askableGaps(pack)
        .filter((g) => g.translation === translation)
        .map((g) => buildSentenceRound(pack, g, false).options ?? [])
        .find((options) => sameWords(options, shown));

      if (!words) {
        throw new Error(
          `No gap sentence translates as "${translation}" with these tiles`,
        );
      }

      return words;
    },
  };
}

export const {
  LANGS,
  targetFor,
  meaningsOf,
  answersTo,
  gapAnswers,
  sentenceWords,
} = answersFor(pack);
