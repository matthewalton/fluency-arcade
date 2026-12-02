/**
 * Which pose Stik, the joystick character on the board's top edge, takes for a duel's outcome.
 * Pure, so Stik follows the reducer's outcomes and adds no game state.
 */
import type { Outcome } from "./types.ts";

/** A row of Stik's sprite sheet (`public/brand/stik/stik.png`). */
export type StikPose = "idle" | "right" | "miss";

/** Cheer when the rival's heart broke, wince when yours did, idle otherwise. */
export function stikPose(outcome: Outcome | null): StikPose {
  switch (outcome?.loser) {
    case "rival":
      return "right";
    case "you":
      return "miss";
    case null:
    case undefined:
      return "idle";
  }
}
