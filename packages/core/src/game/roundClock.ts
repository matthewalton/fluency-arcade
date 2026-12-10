/**
 * A solo duel's clock rules, for the controller that runs its timers: how
 * much of the fuse is lit, and how long an outcome holds on screen.
 */
import { FUSE_SEGMENTS, RULES } from "../config/game.ts";
import type { Outcome } from "./types.ts";

/** The fuse segments still lit with `leftMs` of a round's `totalMs` to go; none once the time is up. */
export function fuseLitAt(leftMs: number, totalMs: number): number {
  return Math.max(0, Math.ceil((leftMs / totalMs) * FUSE_SEGMENTS));
}

/**
 * Whether fuse segment `index` is lit with `lit` segments left. The fuse burns
 * from both ends, so it shows `lit` rounded up to even: one segment left keeps
 * the middle pair lit until the time is up.
 */
export function fuseSegmentOn(index: number, lit: number): boolean {
  return Math.abs(index - (FUSE_SEGMENTS - 1) / 2) <= lit / 2;
}

/**
 * How long an outcome holds on screen before the next round or game over.
 * `onBoard`: a Matching pairs board, where a wrong pair has no answer to
 * reveal (its tiles just shake).
 */
export function holdMs(outcome: Outcome, onBoard: boolean): number {
  const reveal =
    outcome.reason === "timeout" || (outcome.reason === "wrong" && !onBoard);

  if (reveal) {
    return RULES.revealMs;
  }

  return outcome.stageCleared ? RULES.stageClearMs : RULES.hitPauseMs;
}
