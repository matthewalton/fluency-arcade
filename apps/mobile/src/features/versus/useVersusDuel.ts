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

import { useDuelSounds } from "@/features/sound/useDuelSounds";

import type { RoomCalls } from "./useVersusRoom";

/** How often the controller catches the screen up with the server's clock. */
const FRAME_MS = 50;
/** No pairs claimed; one array for every render. */
const NO_KEYS: readonly string[] = [];

/**
 * The app's versus duel controller, as the web's `useVersusDuel` and
 * `useVersusRace`: the server's snapshots fed through the duel reducer by
 * core's `versusFrame` each frame (ADR 0002, 0012), answers sent to the
 * server, and what the HUD, the band and the sounds read from it.
 */
export function useVersusDuel(
  snapshot: RoomSnapshot,
  seat: Seat,
  { now, submit, nudge }: Pick<RoomCalls, "now" | "submit" | "nudge">,
) {
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(toRound(snapshot.rounds[0]), { versus: true }),
  );
  const [fuseLit, setFuseLit] = useState(FUSE_SEGMENTS);
  const [pending, setPending] = useState<number | null>(null);
  /** What this player answered, by round number: the result shows their pick against the answer. */
  const given = useRef(new Map<number, string>());
  /** Rounds whose prompt has shown. */
  const [started, setStarted] = useState(0);
  /** A shared board: the WRONG band's pips still lit while a wrong pair holds this seat off it. */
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

  useEffect(() => {
    frame();
    const id = setInterval(frame, FRAME_MS);

    return () => clearInterval(id);
  }, []);

  /** The round on screen, as the server last described it. */
  const current = started > 0 ? (snapshot.rounds[started - 1] ?? null) : null;

  /** Sends an answer; settles once the server has replied (or the send failed). */
  const onSubmit = async (answer: string) => {
    // Answers before the prompt shows or after it is decided aren't sent.
    if (!current || current.result) {
      return;
    }

    // A board's pairs are each their own answer: the rest of the board stays pickable meanwhile.
    if (!current.round.tiles) {
      setPending(current.n);
    }

    given.current.set(current.n, answer);
    // `submit` refreshes the room itself on a failed send.
    await submit(current.n, answer);
    setPending(null);
  };

  // Out of the round: answered wrong (or waiting to hear back on an answer).
  const locked =
    current != null &&
    !current.result &&
    (current.answered.includes(seat) || pending === current.n);
  /** The shared board on screen: each seat's claimed tiles, and the lockout's pips still lit. */
  const board = {
    mine: current?.board?.claimed[seat] ?? NO_KEYS,
    theirs: current?.board?.claimed[otherSeat(seat)] ?? NO_KEYS,
    pips: current?.result ? 0 : pips,
  };
  // Out of the round: this player's wrong answer (on a board, wrong pair) has reached the server.
  const lockedOut =
    (locked && current.answered.includes(seat)) || board.pips > 0;
  // A shared Matching pairs board: each player's pairs, for the HUD and the band.
  const pairs =
    current?.board && state.phase !== "gameOver"
      ? { you: board.mine.length / 2, rival: board.theirs.length / 2 }
      : undefined;

  useDuelSounds({
    versus: true,
    phase: state.phase,
    count: state.count,
    fxKey: state.fxKey,
    outcome: state.outcome,
    fuseLit,
    lockedOut,
    result:
      state.phase === "gameOver"
        ? snapshot.winner === seat
          ? "win"
          : "lose"
        : null,
  });

  return { state, fuseLit, locked, lockedOut, board, pairs, onSubmit };
}
