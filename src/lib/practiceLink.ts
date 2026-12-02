"use client";

import type { MinigameId } from "@/game/minigames/ids";
import type { PromptKind } from "@/game/types";

/** A way to practise: the prompt kind of a minigame with a direction, or a minigame without one by id. */
export type PracticeKind = PromptKind | MinigameId;

/**
 * The way to practise, handed from the Wordbook to the Single player area in
 * memory during a client-side navigation, so the practice duel is the first
 * thing shown. Lost on a reload, which shows the Single player menu.
 */
let practiceWay: PracticeKind | null = null;

/** Called as a practice link navigates to the Single player area. */
export function startPractice(kind: PracticeKind) {
  practiceWay = kind;
}

/** The way to practise, once: later calls return null until the next startPractice. */
export function takePracticeWay(): PracticeKind | null {
  const kind = practiceWay;
  practiceWay = null;
  return kind;
}
