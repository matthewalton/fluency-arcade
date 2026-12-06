import {
  MINIGAME_PROMPT_KINDS,
  promptKindFor,
  type RoundVersusMinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Direction, PromptKind } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import type { AnyMinigame, Minigame } from "../types";
import { gapGuard } from "./gap-guard/GapGuard";
import { listening } from "./listening/Listening";
import { matchingPairs } from "./matching-pairs/MatchingPairs";
import { multipleChoice } from "./multiple-choice/MultipleChoice";
import { sentenceBuilding } from "./sentence-building/SentenceBuilding";
import { typingRace } from "./typing-race/TypingRace";
import { wordStrike } from "./word-strike/WordStrike";

/** Minigame registry. New minigames are added here as separate modules. */
export const MINIGAMES: AnyMinigame[] = [
  wordStrike,
  gapGuard,
  multipleChoice,
  sentenceBuilding,
  matchingPairs,
  typingRace,
  // Last, so its card, shown only once a voice is known, never moves another.
  listening,
];

export function getMinigame(id: string): AnyMinigame {
  return MINIGAMES.find((m) => m.id === id) ?? MINIGAMES[0];
}

const VERSUS_MINIGAMES: Record<RoundVersusMinigameId, Minigame> = {
  "word-strike": wordStrike,
  "gap-guard": gapGuard,
  "multiple-choice": multipleChoice,
  "sentence-building": sentenceBuilding,
  "matching-pairs": matchingPairs,
  listening,
};

export const getVersusMinigame = (id: RoundVersusMinigameId): Minigame =>
  VERSUS_MINIGAMES[id];

/** The minigames the pack has content for, in registry order. */
export function minigamesFor(pack: LanguagePack): AnyMinigame[] {
  return MINIGAMES.filter((m) => m.hasContent(pack));
}

/**
 * The prompt kinds a duel of this minigame asks, so the missed items it works
 * in come from them: its one direction's kind, or every kind it may ask.
 */
export function promptKindsOf(
  minigame: AnyMinigame,
  direction: Direction,
): readonly PromptKind[] {
  return minigame.usesDirection
    ? [promptKindFor(minigame.id, direction)]
    : MINIGAME_PROMPT_KINDS[minigame.id];
}

/**
 * The missed items a practice duel of this minigame asks, from the account's
 * missed lists; null for a guest or while the list loads.
 */
export function practicePool(
  minigame: AnyMinigame,
  pack: LanguagePack,
  missed: Partial<Record<PromptKind, readonly string[]>> | null,
  direction: Direction,
): string[] | null {
  const lists = promptKindsOf(minigame, direction).map(
    (kind) => missed?.[kind],
  );

  if (lists.some((list) => !list)) {
    return null;
  }

  const ids = new Set(lists.flatMap((list) => list ?? []));

  return minigame.practiceItems?.(pack, [...ids]) ?? [];
}

/** How many missed items a practice duel of this minigame would ask; null for a guest or while the list loads. */
export const practiceCount = (
  ...args: Parameters<typeof practicePool>
): number | null => practicePool(...args)?.length ?? null;
