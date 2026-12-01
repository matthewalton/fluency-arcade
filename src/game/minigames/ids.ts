import type { PromptKind } from "../types";

/**
 * Every minigame's id and the prompt kinds it may ask. Plain data, so the
 * server can check a duel without loading the minigames' components.
 */
export const MINIGAME_PROMPT_KINDS = {
  "word-strike": ["toTarget", "toBase"],
  "gap-guard": ["gap"],
  "multiple-choice": ["toTarget", "toBase"],
} as const satisfies Record<string, readonly PromptKind[]>;

export type MinigameId = keyof typeof MINIGAME_PROMPT_KINDS;

/**
 * The minigames whose duel asks every round the duel's one direction. Multiple
 * choice picks a direction per round instead, so its duel has none. Keep in
 * step with `usesDirection` on each minigame module (components stay out of
 * this file so the server can load it).
 */
export const FIXED_DIRECTION_MINIGAMES: readonly MinigameId[] = ["word-strike"];

/** What a versus room can run, Word Strike first as its default. Multiple choice is solo only for now. */
export const VERSUS_MINIGAME_IDS = ["word-strike", "gap-guard"] as const satisfies readonly MinigameId[];

export type VersusMinigameId = (typeof VERSUS_MINIGAME_IDS)[number];
