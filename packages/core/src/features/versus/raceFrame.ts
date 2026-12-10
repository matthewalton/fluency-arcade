import { RACE, RULES } from "../../config/game.ts";
import type {
  RaceAction,
  RaceState,
} from "../../game/minigames/typing-race/race.ts";
import type { RacePiece } from "../../game/minigames/typing-race/raceText.ts";

/**
 * One frame of a versus Typing race on the server's clock (`now`): the
 * countdown starts, beats and starts the race at `startsAt` with the race's
 * `pieces`; then the whole seconds left until `deadline`, and time up there.
 * `running` is whether the race is on, so the app's frame work (sending
 * words, asking the server to end it) runs.
 */
export function raceFrame(
  { phase, count }: Pick<RaceState, "phase" | "count">,
  {
    startsAt,
    deadline,
    now,
    pieces,
  }: { startsAt: number; deadline: number; now: number; pieces: RacePiece[] },
): { action: RaceAction | null; secondsLeft: number | null; running: boolean } {
  if (phase === "idle") {
    return { action: { type: "countdown" }, secondsLeft: null, running: false };
  }

  if (phase === "countdown") {
    const left = startsAt - now;
    const action: RaceAction | null =
      left <= 0
        ? { type: "start", pieces, at: startsAt }
        : count > 0 &&
            left <= RULES.countdownGoMs + (count - 1) * RULES.countdownBeatMs
          ? { type: "tick" }
          : null;

    return { action, secondsLeft: null, running: false };
  }

  return {
    // Time's up: no more typing.
    action: now >= deadline ? { type: "timeUp" } : null,
    secondsLeft: Math.max(
      0,
      Math.min(RACE.runMs / 1000, Math.ceil((deadline - now) / 1000)),
    ),
    running: true,
  };
}
