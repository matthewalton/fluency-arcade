import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import { FUSE_SEGMENTS, RACE, RULES } from "@/config/game";
import { useDuelSounds } from "@/features/sound/useDuelSounds";
import {
  initialRace,
  raceReducer,
  timeBarLit,
} from "@/game/minigames/typing-race/race";
import { splitTyped } from "@/game/minigames/typing-race/raceWord";
import type { LanguagePack } from "@/packs/types";

import type { useVersusRoom } from "./useVersusRoom";
import { matchEnded, type RoomSnapshot, type Seat } from "./versus";
import { racePiecesOf } from "./versusRace";

/** How often the race's clock is read: the HUD's seconds and the countdown's beats. */
const FRAME_MS = 100;
/** A word send the server didn't take is tried again this many times, after this pause, doubling each time. */
const SEND_RETRIES = 3;
const SEND_RETRY_MS = 400;

/** The room's calls a race makes. */
export type RaceCalls = Pick<
  ReturnType<typeof useVersusRoom>,
  "now" | "sendWords" | "nudge"
>;

/**
 * A versus Typing race's controller (ADR 0012): solo's pure reducer, run on
 * the server's clock. The countdown and the race's start and deadline are
 * the server's, so both browsers' clocks agree; each finished word goes to
 * the server, one send at a time with every word finished since the last;
 * past the deadline it asks the server to end the race. Also the time bar
 * and the sounds.
 */
export function useVersusTypingRace(
  snapshot: RoomSnapshot,
  seat: Seat,
  pack: LanguagePack,
  { now, sendWords, nudge }: RaceCalls,
) {
  const [state, dispatch] = useReducer(raceReducer, undefined, initialRace);
  // Whole seconds left: the HUD changes once a second, not every frame.
  const [secondsLeft, setSecondsLeft] = useState(RACE.runMs / 1000);
  const race = snapshot.rounds.at(0);
  const promptId = race?.round.promptId;
  const pieces = promptId ? racePiecesOf(pack, promptId) : [];
  const over = matchEnded(snapshot);

  const frame = useEffectEvent(() => {
    if (!race || over) {
      return;
    }

    const t = now();

    if (state.phase === "idle") {
      dispatch({ type: "countdown" });

      return;
    }

    if (state.phase === "countdown") {
      const left = race.startsAt - t;

      if (left <= 0) {
        dispatch({ type: "start", pieces, at: race.startsAt });
      } else if (
        state.count > 0 &&
        left <= RULES.countdownGoMs + (state.count - 1) * RULES.countdownBeatMs
      ) {
        dispatch({ type: "tick" });
      }

      return;
    }

    setSecondsLeft(
      Math.max(0, Math.min(RACE.runMs, Math.ceil((race.deadline - t) / 1000))),
    );

    // Time's up: no more typing, and the server is asked to end the race until it has.
    if (t >= race.deadline) {
      dispatch({ type: "timeUp" });
      nudge();
    }
  });

  useEffect(() => {
    const id = window.setInterval(frame, FRAME_MS);

    return () => window.clearInterval(id);
  }, []);

  // Every word finished since the server's count goes in one send; the next
  // waits for its reply, which carries the server's new count. A send the
  // server didn't take (refused, or offline) is tried again a few times with
  // a growing pause, never past the deadline. Hand-written: what to send next
  // depends on the server's count in the reply, and a refusal is a normal
  // reply, so a query library's retry (same payload, errors only) can't do it.
  const sentTo = race?.race?.progress[seat].finished ?? 0;
  const sentToRef = useRef(sentTo);
  const sending = useRef(false);
  const failures = useRef(0);
  const retryRef = useRef<number | undefined>(undefined);
  const [sends, countSend] = useReducer((n: number) => n + 1, 0);
  const finished = state.done.length;
  const deadline = race?.deadline ?? 0;

  useEffect(() => {
    sentToRef.current = sentTo;
  }, [sentTo]);

  const sendNew = useEffectEvent(async () => {
    const from = sentTo;

    sending.current = true;

    // A catch, not `finally`: the React Compiler can't compile `finally`.
    try {
      await sendWords(
        from,
        state.done.slice(from).map((d) => d.typed),
      );
    } catch {
      // `sendWords` refreshes the room itself on a failed send; this only frees the next send.
    }

    sending.current = false;

    // Taken: the server's new count runs the effect again if more words wait.
    if (sentToRef.current !== from) {
      failures.current = 0;

      return;
    }

    failures.current += 1;

    if (failures.current <= SEND_RETRIES) {
      retryRef.current = window.setTimeout(
        countSend,
        SEND_RETRY_MS * 2 ** (failures.current - 1),
      );
    }
  });

  useEffect(() => () => window.clearTimeout(retryRef.current), []);

  const nowFromEffect = useEffectEvent(now);

  useEffect(() => {
    if (
      !sending.current &&
      !over &&
      finished > sentTo &&
      nowFromEffect() < deadline
    ) {
      void sendNew();
    }
  }, [finished, sentTo, over, sends, deadline]);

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

  useDuelSounds({
    versus: true,
    phase: over ? "gameOver" : phase,
    count: state.count,
    fxKey: 0,
    outcome: null,
    fuseLit: lit,
    lockedOut: false,
    // A draw ends with no jingle.
    result:
      over && !snapshot.draw
        ? snapshot.winner === seat
          ? "win"
          : "lose"
        : null,
  });

  return { state, secondsLeft, lit, pieces, over, type, enter };
}
