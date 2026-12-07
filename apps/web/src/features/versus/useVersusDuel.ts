import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import {
  otherSeat,
  type RoomSnapshot,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import {
  firstFrame,
  toRound,
  versusFrame,
} from "@fluency-arcade/core/features/versus/versusFrame";
import { duelReducer, initialDuel } from "@fluency-arcade/core/game/duel";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

/** How often the controller catches the screen up with the server's clock. */
const FRAME_MS = 50;
/** No pairs claimed; one array for every render, so the board's focus effect keyed on it doesn't re-run. */
const NO_KEYS: readonly string[] = [];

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
  const done = useRef(firstFrame());

  const frame = useEffectEvent(() => {
    const step = versusFrame(
      done.current,
      snapshot,
      seat,
      { now: now(), perf: performance.now() },
      (n) => given.current.get(n),
    );

    done.current = step.done;

    for (const action of step.actions) {
      dispatch(action);
    }

    setStarted(step.done.started);

    if (step.fuseLit !== null) {
      setFuseLit(step.fuseLit);
    }

    if (step.pips !== null) {
      setPips(step.pips);
    }

    if (step.nudge) {
      nudge();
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
    const r = current;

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
