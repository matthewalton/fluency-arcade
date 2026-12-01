import type { Direction, PromptKind } from "../types.ts";

/**
 * Every minigame's id and the prompt kinds it may ask. Plain data, so the
 * server can check a duel without loading the minigames' components.
 */
export const MINIGAME_PROMPT_KINDS = {
  "word-strike": ["toTarget", "toBase"],
  "gap-guard": ["gap"],
  "matching-pairs": ["matchToTarget", "matchToBase"],
} as const satisfies Record<string, readonly PromptKind[]>;

export type MinigameId = keyof typeof MINIGAME_PROMPT_KINDS;

/** Every minigame id a versus room can run, Word Strike first as its default. Matching pairs is solo only (#69). */
export const MINIGAME_IDS = ["word-strike", "gap-guard"] as const satisfies readonly MinigameId[];

export type VersusMinigameId = (typeof MINIGAME_IDS)[number];

/** The prompt kind a duel of this minigame asks: its direction, or gaps. */
export function promptKindFor(minigame: MinigameId, direction: Direction): PromptKind {
  switch (minigame) {
    case "word-strike":
      return direction;
    case "gap-guard":
      return "gap";
    case "matching-pairs":
      return direction === "toTarget" ? "matchToTarget" : "matchToBase";
    default: {
      const unhandled: never = minigame;
      throw new Error(`Unknown minigame ${String(unhandled)}`);
    }
  }
}

/** Whether a duel's prompt kind is one this minigame asks in this direction; a minigame without one (Gap Guard) has `null`. */
export function isKindOf(minigame: MinigameId, direction: Direction | null, kind: PromptKind): boolean {
  if ((minigame !== "gap-guard") !== (direction !== null)) return false;
  return kind === promptKindFor(minigame, direction ?? "toTarget");
}

/** The minigame and direction a prompt kind belongs to; the way back from `promptKindFor`. */
export function wayOf(kind: PromptKind): { minigame: MinigameId; direction: Direction | null } {
  switch (kind) {
    case "toTarget":
    case "toBase":
      return { minigame: "word-strike", direction: kind };
    case "gap":
      return { minigame: "gap-guard", direction: null };
    case "matchToTarget":
      return { minigame: "matching-pairs", direction: "toTarget" };
    case "matchToBase":
      return { minigame: "matching-pairs", direction: "toBase" };
    default: {
      const unhandled: never = kind;
      throw new Error(`Unknown prompt kind ${String(unhandled)}`);
    }
  }
}
