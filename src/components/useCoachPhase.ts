"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { COACH } from "@/config/game";
import { markShown, wasShown } from "@/lib/coachTip";

/**
 * Where the coach bubble is in its chat-style arrival: `dots` while the tip
 * loads, `hold` once it is there but the dots haven't been up long enough,
 * `open` while the bubble grows, `typing` while the tip types in and the
 * button fades up, `done` once the whole message shows.
 */
export type CoachPhase = "dots" | "hold" | "open" | "typing" | "done";

/** sessionStorage, or null where reading it throws (blocked site data). */
function sessionStore(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    // Blocked: every tip plays, as in a new session.
    return null;
  }
}

/** sessionStorage changes only through this tab's own `markShown`, after which the tip is already `done`. */
const noSubscription = () => () => undefined;

/** How long the tip takes to type in: a fixed rate per character, capped for a long tip. */
export const charMs = (chars: number) =>
  Math.min(COACH.charMs, COACH.typeMaxMs / Math.max(1, chars));

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Plays the coach's arrival for the tip with this `tipKey` (null while it
 * loads) and `chars` characters; `skip` shows the whole message at once. A
 * tip already shown in this tab skips straight to `done`; one that is there
 * from the first render skips the dots.
 */
export function useCoachPhase(
  key: string | null,
  chars: number,
): { phase: CoachPhase; skip: () => void } {
  // Already shown in this tab: read in the browser only, so the server
  // render and hydration both start as not shown.
  const seen = useSyncExternalStore(
    noSubscription,
    () => key !== null && wasShown(sessionStore(), key),
    () => false,
  );
  const [state, setState] = useState<{ key: string | null; phase: CoachPhase }>(
    () => ({ key, phase: key ? "open" : "dots" }),
  );
  const dotsSince = useRef(0);
  // A new tip (or loading again) restarts the arrival.
  const current: typeof state =
    state.key === key ? state : { key, phase: key ? "hold" : "dots" };

  if (current !== state) {
    setState(current);
  }

  const phase: CoachPhase = seen ? "done" : current.phase;

  useEffect(() => {
    if (!key) {
      dotsSince.current = Date.now();

      return;
    }

    if (phase === "done") {
      markShown(sessionStore(), key);

      return;
    }

    // Only a loading coach shows the dots, and it has no key.
    if (phase === "dots") {
      return;
    }

    const still = reducedMotion();
    const steps: Record<
      Exclude<CoachPhase, "dots" | "done">,
      [CoachPhase, number]
    > = {
      hold: [
        still ? "done" : "open",
        COACH.dotsMinMs - (Date.now() - dotsSince.current),
      ],
      open: [still ? "done" : "typing", still ? 0 : COACH.openMs],
      typing: [
        "done",
        chars * charMs(chars) + COACH.buttonDelayMs + COACH.buttonMs,
      ],
    };
    const [next, wait] = steps[phase];
    const id = window.setTimeout(
      () => setState((s) => (s.key === key ? { key, phase: next } : s)),
      Math.max(0, wait),
    );

    return () => window.clearTimeout(id);
  }, [key, phase, chars]);

  return {
    phase,
    skip: () => setState({ key, phase: key ? "done" : "dots" }),
  };
}
