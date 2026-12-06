import { gapGuardRules } from "@fluency-arcade/core/game/minigames/gap-guard/gapGuardRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import { wordStrikeRules } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type { RoundRules } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

/** The minigames the mobile app plays so far, in the hub's order. */
export const MINIGAME_IDS = ["word-strike", "gap-guard"] as const;

export type MobileMinigameId = (typeof MINIGAME_IDS)[number];

/** Each minigame's rules, all from core: the app only draws them. */
export const MINIGAME_RULES: Record<MobileMinigameId, RoundRules> = {
  "word-strike": wordStrikeRules,
  "gap-guard": gapGuardRules,
};

export const isMinigameId = (id: unknown): id is MobileMinigameId =>
  MINIGAME_IDS.some((known) => known === id);

/** The minigames the pack has content for; a card shows only for these. */
export const minigamesFor = (pack: LanguagePack): MobileMinigameId[] =>
  MINIGAME_IDS.filter((id) => HAS_CONTENT[id](pack));
