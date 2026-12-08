import {
  matchEnded,
  type RoomSnapshot,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import { racePiecesOf } from "@fluency-arcade/core/features/versus/versusRace";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent, useReducer, useRef } from "react";

import { useDuelSounds } from "@/features/sound/useDuelSounds";

import { useRaceClock } from "./useRaceClock";
import type { RoomCalls } from "./useVersusRoom";

/** A word send the server didn't take is tried again this many times, after this pause, doubling each time. */
const SEND_RETRIES = 3;
const SEND_RETRY_MS = 400;

/**
 * The app's versus Typing race controller, as the web's
 * `useVersusTypingRace` (ADR 0012): the race clock on the server's clock;
 * every word finished since the server's count goes in one send, the next
 * waiting for its reply; past the deadline it asks the server to end the
 * race. Also the time bar and the sounds.
 */
export function useVersusTypingRace(
  snapshot: RoomSnapshot,
  seat: Seat,
  pack: LanguagePack,
  { now, sendWords, nudge }: Pick<RoomCalls, "now" | "sendWords" | "nudge">,
) {
  const race = snapshot.rounds.at(0);
  const promptId = race?.round.promptId;
  const pieces = promptId ? racePiecesOf(pack, promptId) : [];
  const over = matchEnded(snapshot);
  const deadline = race?.deadline ?? 0;
  const { state, secondsLeft, lit, type, enter } = useRaceClock({
    now,
    startsAt: race?.startsAt,
    deadline,
    pieces,
    over,
    // Past the deadline the server is asked to end the race until it has.
    onFrame: (t) => {
      if (race && t >= race.deadline) {
        nudge();
      }
    },
  });

  // A send the server didn't take (refused, or offline) is tried again a few
  // times with a growing pause, never past the deadline. Hand-written, as on
  // the web: what to send next depends on the server's count in the reply.
  const sentTo = race?.race?.progress[seat].finished ?? 0;
  const sentToRef = useRef(sentTo);
  const sending = useRef(false);
  const failures = useRef(0);
  const retryRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [sends, countSend] = useReducer((n: number) => n + 1, 0);
  const finished = state.done.length;

  useEffect(() => {
    sentToRef.current = sentTo;
  }, [sentTo]);

  const sendNew = useEffectEvent(async () => {
    const from = sentTo;

    sending.current = true;
    // `sendWords` catches its own failure and refreshes the room.
    await sendWords(
      from,
      state.done.slice(from).map((d) => d.typed),
    );
    sending.current = false;

    // Taken: the server's new count runs the effect again if more words wait.
    if (sentToRef.current !== from) {
      failures.current = 0;

      return;
    }

    failures.current += 1;

    if (failures.current <= SEND_RETRIES) {
      retryRef.current = setTimeout(
        countSend,
        SEND_RETRY_MS * 2 ** (failures.current - 1),
      );
    }
  });

  useEffect(() => () => clearTimeout(retryRef.current), []);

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
