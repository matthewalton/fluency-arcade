/**
 * How Stik, the joystick character on the board's top edge, reacts to a solo
 * duel's moments. Pure, so Stik follows the reducer's state and adds no game
 * state or timers of its own.
 */
import { FUSE_TICK_FROM, RULES } from "@fluency-arcade/core/config/game";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { holdMs } from "@fluency-arcade/core/game/roundClock";
import type { Round } from "@fluency-arcade/core/game/types";

/**
 * A pose: a row of Stik's sprite sheet (`public/brand/stik/stik.png`), or one
 * of the coach's poses made from its frames (design round 33).
 */
export type StikPose =
  "idle" | "right" | "miss" | "wait" | "wave" | "shrug" | "cheer" | "dizzy";

/** The parts of a duel Stik reacts to. */
export type StikMoment = Pick<
  DuelState,
  "phase" | "outcome" | "combo" | "hearts"
> & { round: Pick<Round, "board"> };

export interface StikReaction {
  pose: StikPose;
  /** An outcome's reaction: how long its feedback band holds, which a one-off pose plays over. */
  reactMs?: number;
}

/**
 * Stik's pose for this moment of a solo duel or the daily (#108): a wave at
 * the countdown, a reaction held for each outcome's feedback band, a look
 * around while the round's fuse is low (`fuseLit` segments left), idle otherwise.
 */
export function stikReaction(
  { phase, outcome, combo, hearts, round }: StikMoment,
  fuseLit: number,
): StikReaction {
  if (phase === "countdown") {
    return { pose: "wave" };
  }

  if (phase === "gameOver" || phase === "idle") {
    return { pose: "idle" };
  }

  if (!outcome?.loser) {
    // The fuse ticks from a quarter left; Stik looks around with it.
    return {
      pose: phase === "playing" && fuseLit <= FUSE_TICK_FROM ? "wait" : "idle",
    };
  }

  const reactMs = holdMs(outcome, round.board != null);

  // The more specific moment wins: last heart, then stage clear or combo cap.
  if (outcome.loser === "rival") {
    const cheers = outcome.stageCleared || combo >= RULES.comboCap;

    return { pose: cheers ? "cheer" : "right", reactMs };
  }

  if (hearts.you === 1) {
    return { pose: "dizzy", reactMs };
  }

  return { pose: outcome.reason === "timeout" ? "shrug" : "miss", reactMs };
}

/** The reactions a tap on Stik picks from: every pose drawn, bar idle and wait. */
const TAP_POSES = ["wave", "cheer", "right", "shrug", "dizzy", "miss"] as const;

/**
 * The reaction a tap on Stik plays (#626): a random one of his poses, never
 * the one the last tap played (`last`).
 */
export function tapReaction(
  last: StikPose | null,
  random: () => number = Math.random,
): StikPose {
  const poses = TAP_POSES.filter((pose) => pose !== last);

  return poses[Math.floor(random() * poses.length)];
}
