import { FUSE_SEGMENTS, RULES } from "@fluency-arcade/core/config/game";
import { duelReducer, initialDuel } from "@fluency-arcade/core/game/duel";
import type { Round } from "@fluency-arcade/core/game/types";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import type { ArenaRoundView, ArenaView } from "./arena";

/** How often the controller catches the screen up with the server's clock. */
const FRAME_MS = 50;
/** Ask the server again if the next challenge hasn't come this long after its pause should have ended. */
const LATE_MS = 1_000;

/** No pairs claimed or held by the rival: one array for every render. */
const NO_KEYS: readonly string[] = [];

/** A challenge as the duel reducer takes it; the answers stay empty until it is decided. */
function toRound(r: ArenaRoundView): Round {
  return {
    ...r.round,
    accepted: r.result?.accepted ?? [],
    reveal: r.result?.reveal ?? r.round.prompt,
  };
}

/** Where the reducer has been walked to: the countdown, challenges shown and decided, and game over. */
interface Walked {
  countdown: boolean;
  count: number;
  started: number;
  resolved: number;
  over: boolean;
  resolvedAt: number;
}

/**
 * The Arena duel controller: the server's view of this player's challenges
 * fed through the duel reducer as an Arena duel (ADR 0002), as Versus's
 * controller does. Each frame walks the reducer to where the view says the
 * duel is: countdown beats, challenges at their start times, outcomes as they
 * arrive, and game over once the match has ended and the last outcome has
 * been on screen.
 */
export function useArenaDuel({
  view,
  now,
  submit,
  nudge,
}: {
  view: ArenaView;
  now: () => number;
  submit: (n: number, given: string) => Promise<void>;
  nudge: () => void;
}) {
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(toRound(view.rounds[0]), { versus: true, arena: true }),
  );
  const [fuseLit, setFuseLit] = useState(FUSE_SEGMENTS);
  const [pending, setPending] = useState<number | null>(null);
  /** What this player answered, by challenge number: the result shows their pick against the answer. */
  const given = useRef(new Map<number, string>());
  const [started, setStarted] = useState(0);
  const done = useRef<Walked>({
    countdown: false,
    count: RULES.countdownFrom,
    started: 0,
    resolved: 0,
    over: false,
    resolvedAt: 0,
  });

  const countdown = (d: Walked, first: ArenaRoundView, t: number) => {
    if (!d.countdown) {
      dispatch({ type: "countdown" });
      d.countdown = true;
    }

    const left = first.startsAt - t;
    const target =
      left > RULES.countdownGoMs
        ? Math.min(
            RULES.countdownFrom,
            Math.ceil((left - RULES.countdownGoMs) / RULES.countdownBeatMs),
          )
        : 0;

    while (d.count > target) {
      dispatch({ type: "tick" });
      d.count -= 1;
    }
  };

  /** Outcomes and challenges in order, as far as the server's clock has got; true when it moved one on. */
  const step = (d: Walked, t: number): boolean => {
    const current = d.started > 0 ? view.rounds.at(d.started - 1) : undefined;

    if (current?.result && d.resolved < d.started) {
      const { reason } = current.result;

      dispatch({
        type: "resolve",
        // A right answer is a hit (it breaks no rival heart in Arena); a miss breaks yours.
        loser: reason === "correct" ? "rival" : "you",
        reason,
        given: given.current.get(current.n),
        round: toRound(current),
        at: performance.now(),
      });
      d.resolved += 1;
      d.resolvedAt = performance.now();

      return true;
    }

    const next = view.rounds.at(d.started);

    if (!next || t < next.startsAt || d.resolved !== d.started) {
      return false;
    }

    const action = {
      round: toRound(next),
      at: performance.now(),
      fuseMs: next.fuseMs,
    };

    dispatch(
      d.started === 0
        ? { type: "start", ...action }
        : { type: "next", ...action },
    );
    d.started += 1;
    setStarted(d.started);
    setFuseLit(FUSE_SEGMENTS);

    return true;
  };

  const frame = useEffectEvent(() => {
    const d = done.current;
    const t = now();
    const first = view.rounds.at(0);

    if (!first || d.over) {
      return;
    }

    if (d.started === 0) {
      countdown(d, first, t);
    }

    // A flag, not `for (;;)`: the React Compiler can't compile an endless `for`.
    let stepped = true;

    while (stepped) {
      stepped = step(d, t);
    }

    const current = d.started > 0 ? view.rounds.at(d.started - 1) : undefined;
    const shown = performance.now() - d.resolvedAt;

    if (view.over) {
      // Ended: once the last outcome has been on screen (or at once, mid-challenge).
      if (d.resolved < d.started && current?.result) {
        return;
      }

      if (current?.result == null || shown >= RULES.revealMs) {
        dispatch({ type: "gameOver", forfeit: true });
        d.over = true;
      }

      return;
    }

    if (current && !current.result) {
      const left = (current.deadline - t) / current.fuseMs;

      // Listening: the first saying's lead is over, so the fuse is drawn running.
      if (current.round.spoken && left <= 1) {
        dispatch({ type: "spoken" });
      }

      setFuseLit(
        Math.max(0, Math.min(FUSE_SEGMENTS, Math.ceil(left * FUSE_SEGMENTS))),
      );

      // Time's up: ask the server to end the challenge.
      if (left <= 0) {
        nudge();
      }
    } else if (current?.result && !view.rounds.at(d.started)) {
      // Decided, but no next challenge yet: ask for it.
      if (shown > RULES.revealMs + LATE_MS) {
        nudge();
      }
    }
  });

  // An interval, not requestAnimationFrame: a hidden tab's intervals still run, so it still asks the server to end a challenge whose time is up.
  useEffect(() => {
    frame();
    const timer = window.setInterval(frame, FRAME_MS);

    return () => window.clearInterval(timer);
  }, []);

  const current = started > 0 ? (view.rounds[started - 1] ?? null) : null;

  /** Sends an answer; settles once the server has replied (or the send failed). */
  const onSubmit = async (answer: string) => {
    const r =
      done.current.started > 0
        ? view.rounds.at(done.current.started - 1)
        : undefined;

    if (!r || r.result) {
      return;
    }

    // A board's pairs are each their own answer: the rest of the board stays pickable meanwhile.
    if (!r.round.tiles) {
      setPending(r.n);
    }

    given.current.set(r.n, answer);

    // A catch, not `finally`: the React Compiler can't compile `finally`.
    try {
      await submit(r.n, answer);
    } catch {
      // `submit` reads the match again itself on a failed send; this only unlocks the challenge.
    }

    setPending(null);
  };

  const locked = current != null && !current.result && pending === current.n;
  const board = {
    mine: current?.claimed ?? NO_KEYS,
    theirs: NO_KEYS,
    pips: 0,
  };

  // The format on screen: the challenge's shown, or the first's during the countdown.
  const minigame = (current ?? view.rounds[0]).minigame;

  return { state, current, fuseLit, locked, board, onSubmit, minigame };
}
