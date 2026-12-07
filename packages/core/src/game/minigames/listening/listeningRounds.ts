/**
 * Listening's rounds: plain functions with no React, so they can be tested
 * with `node --test`. Relative imports keep it loadable there.
 */
import { MAX_TIER, RULES } from "../../../config/game.ts";
import { withoutClarifier } from "../../../lib/matching.ts";
import { seededRandom } from "../../../lib/random.ts";
import { askableWords, wordsUpToTier } from "../../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../../packs/types.ts";
import type {
  MinigameOptions,
  Round,
  RoundDraw,
  RoundRules,
} from "../../types.ts";
import {
  choiceDraw,
  choiceRound,
} from "../multiple-choice/multipleChoiceRounds.ts";

/** A word's target forms as they are said: a clarifier, "bat (animal)", is not read out. */
const saidForms = (word: WordItem) =>
  [word.target, ...(word.targetAlt ?? [])].map(withoutClarifier);

/**
 * The meanings of every word that sounds like this one: "bat (animal)" and
 * "bat (sports)" can't be told apart by ear, so either meaning is right.
 */
function heardBases(pack: LanguagePack, word: WordItem): string[] {
  const said = new Set(saidForms(word));
  const bases = askableWords(pack)
    .filter((w) => saidForms(w).some((form) => said.has(form)))
    .flatMap((w) => w.base);

  return [...new Set(bases)];
}

/**
 * A word as Listening asks it: the target word spoken, its meaning picked
 * from four options dealt as Multiple choice deals them (target → base). The
 * wrong options and their order follow `random`: pack order, right first,
 * when null (the sample).
 */
export function buildListeningRound(
  pack: LanguagePack,
  word: WordItem,
  random: (() => number) | null,
  fits: (text: string) => boolean = () => true,
): Round {
  return {
    ...choiceRound(pack, word, "toBase", random, fits, heardBases(pack, word)),
    spoken: true,
  };
}

/** A word as a versus round: its wrong options and their order follow from `seed`, so every caller with the same seed gets the same round. */
export const seededListeningRound = (
  pack: LanguagePack,
  word: WordItem,
  seed: string,
): Round => buildListeningRound(pack, word, seededRandom(seed));

/** The longest meaning the card's preview shows, so each of its four chips stays on one line. */
export const PREVIEW_MAX_CHARS = 7;

/**
 * The card's and how-to's sample: the pack's first word with a short meaning,
 * dealt only short wrong options, in the pack's order; the first word if the
 * pack has too few short ones.
 */
export function sampleListeningRound(pack: LanguagePack): Round {
  const fits = (text: string) => text.length <= PREVIEW_MAX_CHARS;
  const words = askableWords(pack);

  for (const word of words) {
    if (fits(word.base[0])) {
      const round = buildListeningRound(pack, word, null, fits);

      if (round.options?.length === RULES.choiceOptions) {
        return round;
      }
    }
  }

  return buildListeningRound(pack, words[0], null);
}

/** The words in the difficulty's tiers, in a shuffled draw order. */
export function startListeningDraw(
  pack: LanguagePack,
  opts: MinigameOptions,
): RoundDraw {
  return choiceDraw(wordsUpToTier(pack, MAX_TIER[opts.difficulty]), (word) =>
    buildListeningRound(pack, word, Math.random),
  );
}

/** Listening's rules, the same in every app: its sample round and its draw. */
export const listeningRules: RoundRules = {
  id: "listening",
  sampleRound: (pack) => sampleListeningRound(pack),
  startDraw: startListeningDraw,
};
