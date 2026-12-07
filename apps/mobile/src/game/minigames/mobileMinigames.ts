import { gapGuardRules } from "@fluency-arcade/core/game/minigames/gap-guard/gapGuardRounds";
import { listeningRules } from "@fluency-arcade/core/game/minigames/listening/listeningRounds";
import { matchingPairsRules } from "@fluency-arcade/core/game/minigames/matching-pairs/matchingPairsRounds";
import { multipleChoiceRules } from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import { sentenceBuildingRules } from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import { wordStrikeRules } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type { RoundRules } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

/** The minigames the mobile app plays so far, in the Single player area's order (the web app's). */
export const MINIGAME_IDS = [
  "word-strike",
  "gap-guard",
  "multiple-choice",
  "sentence-building",
  "matching-pairs",
  "typing-race",
  "listening",
] as const;

export type MobileMinigameId = (typeof MINIGAME_IDS)[number];

/** The minigames played as a duel of rounds; Typing race runs its own screen. */
export type MobileRoundMinigameId = Exclude<MobileMinigameId, "typing-race">;

/** Each round minigame's rules, all from core: the app only draws them. */
export const MINIGAME_RULES: Record<MobileRoundMinigameId, RoundRules> = {
  "word-strike": wordStrikeRules,
  "gap-guard": gapGuardRules,
  "multiple-choice": multipleChoiceRules,
  "sentence-building": sentenceBuildingRules,
  "matching-pairs": matchingPairsRules,
  listening: listeningRules,
};

export const isMinigameId = (id: unknown): id is MobileMinigameId =>
  MINIGAME_IDS.some((known) => known === id);

/**
 * The minigames the pack has content for; a card shows only for these.
 * Listening also needs a voice on the device that `speaks` the language.
 */
export const minigamesFor = (
  pack: LanguagePack,
  speaks: boolean,
): MobileMinigameId[] =>
  MINIGAME_IDS.filter(
    (id) => HAS_CONTENT[id](pack) && (id !== "listening" || speaks),
  );

/** The minigames a Gauntlet run deals for the pack: every one it can play but Typing race. */
export const roundMinigamesFor = (
  pack: LanguagePack,
  speaks: boolean,
): MobileRoundMinigameId[] =>
  minigamesFor(pack, speaks).filter((id) => id !== "typing-race");
