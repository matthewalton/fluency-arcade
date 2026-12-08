import { FUSE_SEGMENTS, RACE } from "@fluency-arcade/core/config/game";
import { raceFrame } from "@fluency-arcade/core/features/versus/raceFrame";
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
    const step = raceFrame(state, { startsAt, deadline, now: t, pieces });

    if (step.secondsLeft !== null) {
      setSecondsLeft(step.secondsLeft);
    }

    if (step.running) {
      onFrame(t);
    }

    if (step.action) {
      dispatch(step.action);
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
