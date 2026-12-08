import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { PromptKind } from "@fluency-arcade/core/game/types";

/** A way to practise: the prompt kind of a minigame with a direction, or a minigame without one by id. */
export type PracticeKind = PromptKind | MinigameId;

/** A practice the Wordbook or a hub tip started: its way, and the items it asks. */
export type Practice = {
  kind: PracticeKind;
  /** The Wordbook's focus items, asked exactly; null for every missed item of that way (the hub tip's chooser). */
  itemIds: readonly string[] | null;
};

/**
 * The practice, handed from the Wordbook or the hub to the Single player area in
 * memory during a client-side navigation, so the practice duel is the first
 * thing shown. Lost on a reload, which shows the Single player menu.
 */
let practice: Practice | null = null;

/** Called as a practice link navigates to the Single player area. */
export function startPractice(
  kind: PracticeKind,
  itemIds: readonly string[] | null = null,
) {
  practice = { kind, itemIds };
}

/** The practice, once: later calls return null until the next startPractice. */
export function takePractice(): Practice | null {
  const taken = practice;

  practice = null;

  return taken;
}
