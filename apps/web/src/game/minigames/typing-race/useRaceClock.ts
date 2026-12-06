import { FUSE_SEGMENTS, RACE, RULES } from "@fluency-arcade/core/config/game";
import {
  initialRace,
  raceReducer,
  timeBarLit,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import type { RacePiece } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import { splitTyped } from "@fluency-arcade/core/game/minigames/typing-race/raceWord";
import { useEffect, useEffectEvent, useReducer, useState } from "react";

/** How often the race's clock is read: the HUD's seconds and the countdown's beats. */
const FRAME_MS = 100;

/**
 * A race against a rival on versus's server clock: solo's pure reducer, its countdown beats and
 * start at `startsAt`, the whole seconds left until `deadline`, the time
 * bar, and the typing. `startsAt` is undefined until the race is known;
 * `onFrame` runs on each frame of typing, and past the deadline, as long as
 * the race isn't `over`.
 */
export function useRaceClock({
  now,
  startsAt,
  deadline,
  pieces,
  over,
  onFrame,
}: {
  now: () => number;
  startsAt: number | undefined;
  deadline: number;
  pieces: RacePiece[];
  over: boolean;
  onFrame: (t: number) => void;
}) {
  const [state, dispatch] = useReducer(raceReducer, undefined, initialRace);
  // Whole seconds left: the HUD changes once a second, not every frame.
  const [secondsLeft, setSecondsLeft] = useState(RACE.runMs / 1000);

  const frame = useEffectEvent(() => {
    if (startsAt === undefined || over) {
      return;
    }

    const t = now();

    if (state.phase === "idle") {
      dispatch({ type: "countdown" });

      return;
    }

    if (state.phase === "countdown") {
      const left = startsAt - t;

      if (left <= 0) {
        dispatch({ type: "start", pieces, at: startsAt });
      } else if (
        state.count > 0 &&
        left <= RULES.countdownGoMs + (state.count - 1) * RULES.countdownBeatMs
      ) {
        dispatch({ type: "tick" });
      }

      return;
    }

    setSecondsLeft(
      Math.max(0, Math.min(RACE.runMs, Math.ceil((deadline - t) / 1000))),
    );
    onFrame(t);

    // Time's up: no more typing.
    if (t >= deadline) {
      dispatch({ type: "timeUp" });
    }
  });

  useEffect(() => {
    const id = window.setInterval(frame, FRAME_MS);

    return () => window.clearInterval(id);
  }, []);

  /** What the input holds now; returns the word still being typed. */
  const type = (value: string, composing: string): string => {
    dispatch({ type: "input", value, composing, at: now() });

    return splitTyped(value, composing).rest;
  };

  /** Enter finishes the word typed so far, as Space does. */
  const enter = () => dispatch({ type: "enter", at: now() });

  const { phase } = state;
  const lit = over
    ? 0
    : phase === "countdown" || phase === "idle"
      ? FUSE_SEGMENTS
      : timeBarLit(secondsLeft * 1000);

  return { state, secondsLeft, lit, type, enter };
}
