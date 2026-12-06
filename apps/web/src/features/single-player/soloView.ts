import type { Direction } from "@fluency-arcade/core/game/types";

/**
 * A practice duel (from the Wordbook) asks only the account's missed items
 * that way can ask (the filtered ones, when the Wordbook was filtered) and
 * keeps no best; it is asked in the way the Wordbook picked, without changing
 * the saved direction.
 */
export interface SoloPractice {
  direction: Direction;
  itemIds: readonly string[];
}

/**
 * The solo screen's view: the menu (duel null) or a duel. The minigame played
 * last stays so its card is the active one back on the menu, and each new run
 * remounts the duel so it starts fresh.
 */
interface SoloView {
  minigameId: string;
  duel: { run: number; practice?: SoloPractice } | null;
}

type SoloViewAction =
  | { type: "play"; minigameId: string; practice?: SoloPractice }
  | { type: "menu" }
  /** A hub tip opens the menu at this minigame's card. */
  | { type: "show"; minigameId: string }
  | { type: "newVisit" };

/** The view after the player plays a minigame, goes back to the menu, follows a hub tip to a card, or the kept page is shown again by a link. */
export function soloView(view: SoloView, action: SoloViewAction): SoloView {
  if (action.type === "menu") {
    return { ...view, duel: null };
  }

  if (action.type === "show") {
    return { minigameId: action.minigameId, duel: null };
  }

  // Coming back by a link (not back or forward) never shows a practice duel from an earlier visit.
  if (action.type === "newVisit") {
    return view.duel?.practice ? { ...view, duel: null } : view;
  }

  // Nothing left to practise (the Wordbook's counts were stale): the menu, as a reload shows.
  if (action.practice?.itemIds.length === 0) {
    return view;
  }

  const run = (view.duel?.run ?? 0) + 1;

  return {
    minigameId: action.minigameId,
    duel: action.practice ? { run, practice: action.practice } : { run },
  };
}
