/**
 * Listening's rounds: plain functions with no React, so they can be tested
 * with `node --test`. Relative imports keep it loadable there.
 */
import { MAX_TIER } from "../../config/game.ts";
import { strings } from "../../i18n/strings.ts";
import { wordsUpToTier } from "../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../packs/types.ts";
import type { MinigameOptions, Round, RoundDraw } from "../types.ts";
import { buildChoiceRound, choiceDraw } from "./multipleChoiceRounds.ts";

/**
 * A word as Listening asks it: the target word spoken, its meaning picked
 * from four options dealt as Multiple choice deals them (target → base).
 */
export function buildListeningRound(
  pack: LanguagePack,
  word: WordItem,
  random: boolean,
): Round {
  return {
    ...buildChoiceRound(pack, word, "toBase", random),
    hint: strings.listening.hint,
    spoken: true,
  };
}

/** The words in the difficulty's tiers, in a shuffled draw order. */
export function startListeningDraw(
  pack: LanguagePack,
  opts: MinigameOptions,
): RoundDraw {
  return choiceDraw(wordsUpToTier(pack, MAX_TIER[opts.difficulty]), (word) =>
    buildListeningRound(pack, word, true),
  );
}
