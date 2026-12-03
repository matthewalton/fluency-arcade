import type { Direction } from "@/game/types";

/**
 * A practice duel (from the Wordbook) asks only the account's missed items
 * (the filtered ones, when the Wordbook was filtered; null asks every missed
 * item) and keeps no best; it is asked in the way the Wordbook picked, without
 * changing the saved direction.
 */
interface SoloPractice {
  direction: Direction;
  itemIds: readonly string[] | null;
}

/**
 * The solo screen's view: the menu (duel null) or a duel. The minigame played
 * last stays so its card is the active one back on the menu, and each new run
 * remounts the duel so it starts fresh.
 */
export interface SoloView {
  minigameId: string;
  duel: { run: number; practice?: SoloPractice } | null;
}

export type SoloViewAction =
  | { type: "play"; minigameId: string; practice?: SoloPractice }
  | { type: "menu" }
  | { type: "newVisit" };

/** The view after the player plays a minigame, goes back to the menu, or the kept page is shown again by a link. */
export function soloView(view: SoloView, action: SoloViewAction): SoloView {
  if (action.type === "menu") {
    return { ...view, duel: null };
  }

  // Coming back by a link (not back or forward) never shows a practice duel from an earlier visit.
  if (action.type === "newVisit") {
    return view.duel?.practice ? { ...view, duel: null } : view;
  }

  const run = (view.duel?.run ?? 0) + 1;

  return {
    minigameId: action.minigameId,
    duel: action.practice ? { run, practice: action.practice } : { run },
  };
}
