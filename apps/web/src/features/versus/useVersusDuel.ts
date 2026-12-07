import { FUSE_SEGMENTS, RULES } from "@fluency-arcade/core/config/game";
import {
  loserSide,
  otherSeat,
  type RoomSnapshot,
  type Seat,
  type VersusRound,
} from "@fluency-arcade/core/features/versus/versus";
import { lockoutPips } from "@fluency-arcade/core/features/versus/versusPairsView";
import { duelReducer, initialDuel } from "@fluency-arcade/core/game/duel";
import type { Round } from "@fluency-arcade/core/game/types";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

/** How often the controller catches the screen up with the server's clock. */
const FRAME_MS = 50;
/** Ask the server again if the next prompt hasn't come this long after its pause should have ended. */
const LATE_MS = 1_000;

/** No pairs claimed; one array for every render, so the board's focus effect keyed on it doesn't re-run. */
const NO_KEYS: readonly string[] = [];

/** A versus round as the duel reducer takes it; the answers stay empty until the round is decided. */
function toRound(r: VersusRound): Round {
  return {
    ...r.round,
    accepted: r.result?.accepted ?? [],
    reveal: r.result?.reveal ?? r.round.prompt,
  };
}

/**
 * Versus duel controller: replaces the solo fuse and CPU (`useDuel`) with the
 * server's snapshots, fed through the same reducer (ADR 0002, 0012). Each
 * frame it walks the reducer forward to where the server's rounds say the
 * duel is: countdown beats, prompts at their start times, outcomes as they
 * arrive, and game over once the last outcome has been on screen.
 */
export function useVersusDuel({
  snapshot,
  seat,
  now,
  submit,
  nudge,
}: {
  snapshot: RoomSnapshot;
  seat: Seat;
  now: () => number;
  submit: (n: number, given: string) => Promise<void>;
  nudge: () => void;
}) {
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(toRound(snapshot.rounds[0]), { versus: true }),
  );
  const [fuseLit, setFuseLit] = useState(FUSE_SEGMENTS);
  const [pending, setPending] = useState<number | null>(null);
  /** What this player answered, by round number: the result shows their pick against the answer. */
  const given = useRef(new Map<number, string>());
  /** Rounds whose prompt has shown. */
  const [started, setStarted] = useState(0);
  /** A shared board: the WRONG band's pips still lit while a wrong pair holds this seat off it; 0 when free to play. */
  const [pips, setPips] = useState(0);

  // What the reducer has been told so far.
  const done = useRef({
    countdown: false,
    count: RULES.countdownFrom,
    started: 0,
    resolved: 0,
    over: false,
    resolvedAt: 0,
    /** The round on screen as the server last described it, for `onSubmit`. */
    current: undefined as VersusRound | undefined,
  });

  const frame = useEffectEvent(() => {
    const s = snapshot;
    const d = done.current;
    const t = now();
    const first = s.rounds.at(0);

    if (!first) {
      return;
    }

    // A player left before the match was won: it ends now, mid-round or not.
    if (s.forfeit) {
      if (!d.over) {
        dispatch({ type: "gameOver", forfeit: true });
        d.over = true;
      }

      return;
    }

    if (!d.countdown) {
      dispatch({ type: "countdown" });
      d.countdown = true;
    }

    if (d.started === 0) {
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
    }

    // Outcomes and prompts in order, as far as the server's clock has got.
    // A flag, not `for (;;)`: the React Compiler can't compile an endless `for`.
    let stepped = true;

    while (stepped) {
      stepped = false;
      const current = d.started > 0 ? s.rounds.at(d.started - 1) : undefined;

      if (current?.result && d.resolved < d.started) {
        const { winner, reason } = current.result;

        dispatch({
          type: "resolve",
          loser: loserSide(winner, seat),
          reason,
          given: given.current.get(current.n),
          round: toRound(current),
          at: performance.now(),
        });
        d.resolved += 1;
        d.resolvedAt = performance.now();
        stepped = true;
        continue;
      }

      const next = s.rounds.at(d.started);

      if (next && t >= next.startsAt && d.resolved === d.started) {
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
        stepped = true;
        continue;
      }
    }

    const current = d.started > 0 ? s.rounds.at(d.started - 1) : undefined;

    d.current = current;

    if (current && !current.result) {
      const left = (current.deadline - t) / current.fuseMs;

      // Listening: the first saying's lead is over, so the fuse is drawn running
      // (the server set the deadline after it; the reducer ignores a repeat).
      if (current.round.spoken && left <= 1) {
        dispatch({ type: "spoken" });
      }

      setFuseLit(
        Math.max(0, Math.min(FUSE_SEGMENTS, Math.ceil(left * FUSE_SEGMENTS))),
      );
      setPips(lockoutPips(current.board?.lockedUntil[seat] ?? null, t));

      // Time's up: ask the server to end the round.
      if (left <= 0) {
        nudge();
      }
    } else if (current?.result && !s.winner && !s.rounds.at(d.started)) {
      // Decided, but no next prompt yet: it may have been missed.
      if (performance.now() - d.resolvedAt > RULES.revealMs + LATE_MS) {
        nudge();
      }
    }

    if (
      s.winner &&
      !d.over &&
      d.resolved === s.rounds.length &&
      performance.now() - d.resolvedAt >= RULES.revealMs
    ) {
      dispatch({ type: "gameOver" });
      d.over = true;
    }
  });

  // An interval, not requestAnimationFrame: a hidden tab stops animation
  // frames altogether, but its intervals still run (if slower), so the duel
  // keeps up and still asks the server to end a round whose time is up.
  useEffect(() => {
    frame();
    const id = window.setInterval(frame, FRAME_MS);

    return () => window.clearInterval(id);
  }, []);

  /** The round on screen, as the server last described it. */
  const current = started > 0 ? (snapshot.rounds[started - 1] ?? null) : null;

  /** Sends an answer; settles once the server has replied (or the send failed). */
  const onSubmit = async (answer: string) => {
    const r = done.current.current;

    // Answers before the prompt shows or after it is decided aren't sent.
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
      // `submit` refreshes the room itself on a failed send; this only unlocks the round.
    }

    setPending(null);
  };

  // Out of the round: answered wrong (or waiting to hear back on an answer).
  const locked =
    current != null &&
    !current.result &&
    (current.answered.includes(seat) || pending === current.n);

  /** The shared board on screen: each seat's claimed tiles, and how long a wrong pair still holds this seat off it. */
  const board = {
    mine: current?.board?.claimed[seat] ?? NO_KEYS,
    theirs: current?.board?.claimed[otherSeat(seat)] ?? NO_KEYS,
    pips: current?.result ? 0 : pips,
  };

  return { state, fuseLit, current, locked, board, onSubmit };
}
