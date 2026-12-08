import {
  matchEnded,
  type RoomSnapshot,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import { racePiecesOf } from "@fluency-arcade/core/features/versus/versusRace";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent, useReducer, useRef } from "react";

import { useDuelSounds } from "@/features/sound/useDuelSounds";
import { useRaceClock } from "@/game/minigames/typing-race/useRaceClock";

import type { useVersusRoom } from "./useVersusRoom";

/** A word send the server didn't take is tried again this many times, after this pause, doubling each time. */
const SEND_RETRIES = 3;
const SEND_RETRY_MS = 400;

/** The room's calls a race makes. */
export type RaceCalls = Pick<
  ReturnType<typeof useVersusRoom>,
  "now" | "sendWords" | "nudge"
>;

/**
 * A versus Typing race's controller (ADR 0012): the race clock
 * (`useRaceClock`) run on the server's clock. The countdown and the race's start and deadline are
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
  const race = snapshot.rounds.at(0);
  const promptId = race?.round.promptId;
  const pieces = promptId ? racePiecesOf(pack, promptId) : [];
  const over = matchEnded(snapshot);
  const { state, secondsLeft, lit, type, enter } = useRaceClock({
    now,
    startsAt: race?.startsAt,
    deadline: race?.deadline ?? 0,
    pieces,
    over,
    // Past the deadline the server is asked to end the race until it has.
    onFrame: (t) => {
      if (race && t >= race.deadline) {
        nudge();
      }
    },
  });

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

  useDuelSounds({
    versus: true,
    phase: over ? "gameOver" : state.phase,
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
