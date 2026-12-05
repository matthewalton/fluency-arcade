import { buildSentenceRound } from "../../src/game/minigames/sentence-building/sentenceBuildingRounds";
import { acceptedTargets } from "../../src/game/minigames/word-strike/wordStrikeRounds";
import { withoutClarifier } from "../../src/lib/matching";
import gaps from "../../src/packs/es-en/gaps.json";
import words from "../../src/packs/es-en/words.json";
import { askableGaps, askableWords, getPackShell } from "../../src/packs/index";
import type { LanguagePack } from "../../src/packs/types";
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
} as LanguagePack;

/** The pack's two languages' codes, as tiles carry them in `lang`. */
export const LANGS = {
  target: pack.meta.target.code,
  base: pack.meta.base.code,
};

/** A target-language answer the prompt (a meaning) accepts. */
export function targetFor(prompt: string) {
  const answer = acceptedTargets(pack, prompt)[0];

  if (!answer) {
    throw new Error(`No word means "${prompt}" in ${PACK}`);
  }

  return withoutClarifier(answer);
}

/** The meanings of a target-language word, as the pack writes them. */
export const meaningsOf = (target: string) =>
  askableWords(pack)
    .filter((w) => withoutClarifier(w.target) === withoutClarifier(target))
    .flatMap((w) => w.base);

/** Every answer a prompt takes: Spanish words for a meaning, meanings for a Spanish word. */
export const answersTo = (prompt: string) => [
  ...acceptedTargets(pack, prompt).map(withoutClarifier),
  ...meaningsOf(prompt),
];

/** The gap sentence shown with this translation. */
function gapFor(translation: string) {
  const gap = askableGaps(pack).find((g) => g.translation === translation);

  if (!gap) {
    throw new Error(`No gap sentence translates as "${translation}"`);
  }

  return gap;
}

/** Gap Guard: the pieces that fill the gap of a sentence with this translation (two sentences may share one, e.g. "The house is big."). */
export const gapAnswers = (translation: string) =>
  askableGaps(pack)
    .filter((g) => g.translation === translation)
    .map((g) => g.answer);

/** Sentence building: the round's tiles in the sentence's order, as the board shows them unshuffled. */
export const sentenceWords = (translation: string) =>
  buildSentenceRound(pack, gapFor(translation), false).options ?? [];
