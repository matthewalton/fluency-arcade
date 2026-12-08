import { VERSUS } from "@fluency-arcade/core/config/game";
import {
  isRoomSnapshot,
  matchEnded,
  roomChannel,
  type RoomError,
  type RoomSnapshot,
  type RoomView,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import type { RoomChoice } from "@fluency-arcade/core/features/versus/versusRounds";
import { listenToChannel } from "@fluency-arcade/core/lib/realtimeLine";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { APP_LINE } from "./appLine";
import { keepSeat, seatToken } from "./roomSeats";
import * as calls from "./versusApi";

/** What FIND OPPONENT searched with: the open room's pack and settings. */
export type SearchSettings = RoomChoice & { packId: string };

/** How often the room is asked for while the live connection is down. */
const POLL_MS = 2_000;
/** Least time between two catch-up asks (a round past its deadline, a late next round). */
const NUDGE_MS = 400;

export type VersusRoomState =
  | { status: "loading" }
  | { status: "error"; error: RoomError | "failed" }
  /** An open room nobody turned up to has expired; SEARCH AGAIN uses `search`. */
  | { status: "expired"; search: SearchSettings }
  | { status: "ready"; seat: Seat; snapshot: RoomSnapshot };

/**
 * The app's side of a versus room (ADR 0012), as the web's `useVersusRoom`:
 * takes or retakes this app's seat, listens for the server's snapshots on
 * the room's channel (present there, so the server knows it is still here),
 * and sends answers, race words, rematch asks and leaving. The newest
 * snapshot wins; `now` is the server's clock as best the app knows it.
 */
export function useVersusRoom(code: string) {
  const [state, setState] = useState<VersusRoomState>({ status: "loading" });
  const tokenRef = useRef<string | null>(null);
  const seqRef = useRef(-1);
  const offsetRef = useRef(0);
  const seatRef = useRef<Seat | null>(null);
  // Whether the newest snapshot's match had ended, so its end is seen once.
  const endedRef = useRef(false);
  const [live, setLive] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  // The newest snapshot while the room is open (FIND OPPONENT's), so its expiry can offer the same search again.
  const openRef = useRef<SearchSettings | null>(null);

  /** Runs one of the room's calls with this seat's token, if it has one. */
  const withToken = async (call: (token: string) => Promise<void>) => {
    const token = tokenRef.current;

    if (token) {
      await call(token);
    }
  };

  const sawEnd = async () => {
    try {
      await withToken((token) => calls.sawMatchEnd(code, token));
    } catch {
      // Offline: the web's Wordbook catches up when its cached page goes stale.
    }
  };

  const apply = (view: RoomView) => {
    if (!view.ok) {
      const open = openRef.current;

      if (view.error === "moved") {
        // Paired with an older open room: this seat is in that room now.
        keepSeat(view.code, view.token);
        router.replace({
          pathname: "/versus/[code]",
          params: { code: view.code },
        });
      } else if (view.error === "missing" && open) {
        setState({ status: "expired", search: open });
      } else {
        setState({ status: "error", error: view.error });
      }

      return;
    }

    if (view.snapshot.seq < seqRef.current) {
      return;
    }

    const ended = matchEnded(view.snapshot);

    if (ended && !endedRef.current) {
      // The match's rounds are in word history: the Wordbook reads them again.
      void queryClient.invalidateQueries({ queryKey: ["wordbook"] });
      void queryClient.invalidateQueries({ queryKey: ["word-stats"] });
      // And the versus record, with the rating the match moved.
      void queryClient.invalidateQueries({ queryKey: ["versus-record"] });
      void sawEnd();
    }

    const { open, packId, minigame, random, direction, difficulty, raceText } =
      view.snapshot;

    openRef.current = open
      ? { packId, minigame, random, direction, difficulty, raceText }
      : null;
    endedRef.current = ended;
    seqRef.current = view.snapshot.seq;
    seatRef.current = view.seat;
    offsetRef.current = view.snapshot.serverNow - Date.now();
    setState({ status: "ready", seat: view.seat, snapshot: view.snapshot });
  };

  const refresh = async () => {
    try {
      await withToken(async (token) =>
        apply(await calls.roomState(code, token)),
      );
    } catch {
      // Offline for a moment; the next ask catches up.
    }
  };

  // The effects below run on their own deps, not on these functions' identity.
  const applyFromEffect = useEffectEvent(apply);
  const refreshFromEffect = useEffectEvent(refresh);

  // Take or retake the seat, then load the room.
  useEffect(() => {
    let current = true;
    // Two steps, so each checks `current` after its own wait.
    const show = async (token: string) => {
      const view = await calls.roomState(code, token);

      if (current) {
        applyFromEffect(view);
      }
    };
    const enter = async () => {
      try {
        const seat = await seatToken(code);

        if (!current) {
          return;
        }

        if ("error" in seat) {
          setState({ status: "error", error: seat.error });

          return;
        }

        tokenRef.current = seat.token;
        await show(seat.token);
      } catch {
        if (current) {
          setState({ status: "error", error: "failed" });
        }
      }
    };

    void enter();

    return () => {
      current = false;
    };
  }, [code]);

  const lastNudge = useRef(0);
  const nudging = useRef(false);
  const ask = async () => {
    nudging.current = true;
    await refresh();
    nudging.current = false;
  };
  /**
   * Ask the server to catch up, e.g. a round's time is up: at most every
   * NUDGE_MS and one at a time, dropping the rest, since the frame asks
   * again. A hand-written throttle, as the web's: nothing installed has one.
   */
  const nudge = () => {
    if (!nudging.current && Date.now() - lastNudge.current >= NUDGE_MS) {
      lastNudge.current = Date.now();
      void ask();
    }
  };

  // Listen, and be present, once seated.
  const seated = state.status === "ready";

  useEffect(() => {
    if (!seated) {
      return;
    }

    return listenToChannel(
      roomChannel(code),
      () =>
        tokenRef.current
          ? calls.listenToken(code, tokenRef.current)
          : Promise.resolve(null),
      {
        onMessage: (name, data) => {
          // The server publishes snapshots under this name; anything else is dropped.
          if (name === "room" && seatRef.current && isRoomSnapshot(data)) {
            applyFromEffect({
              ok: true,
              seat: seatRef.current,
              snapshot: data,
            });
          }
        },
        // The other seat's presence went: the server decides whether that player has left.
        onLeave: () => void refreshFromEffect(),
        onOpen: setLive,
        // The app has no error tracker yet: a faulty line shows as the poll below taking over.
        onFault: () => undefined,
      },
      APP_LINE,
    );
  }, [seated, code]);

  // Without the live connection, ask the server instead, as the web does.
  useEffect(() => {
    if (!seated || live) {
      return;
    }

    const id = setInterval(() => void refreshFromEffect(), POLL_MS);

    return () => clearInterval(id);
  }, [seated, live]);

  // Waiting in an open room: ask now and then, so the server can pair this
  // waiter with an older open room, and so its expiry is seen, as the web does.
  const searching = state.status === "ready" && state.snapshot.open;

  useEffect(() => {
    if (!searching) {
      return;
    }

    const id = setInterval(
      () => void refreshFromEffect(),
      VERSUS.searchRetryMs,
    );

    return () => clearInterval(id);
  }, [searching]);

  /** Sends one of the room's moves; the reply is the room as it now stands. */
  const move = async (call: (token: string) => Promise<RoomView>) => {
    try {
      await withToken(async (token) => apply(await call(token)));
    } catch {
      void refresh();
    }
  };

  /** Leaves the room for good (MENU): before the match is won, that loses it. */
  const leave = () => {
    const send = async () => {
      try {
        await withToken((token) => calls.leaveRoom(code, token));
      } catch {
        // Offline: the rival's presence check finds this seat gone instead.
      }
    };

    void send();
  };

  // The room's screen going away by any way out (BACK, MENU, the swipe back,
  // Android's back button) leaves the room, so an open room someone walked
  // away from isn't matched; leaving twice is safe.
  const leaveFromEffect = useEffectEvent(leave);

  useEffect(() => () => leaveFromEffect(), []);

  return {
    state,
    now: () => Date.now() + offsetRef.current,
    nudge,
    submit: (n: number, given: string) =>
      move((token) => calls.answerRound(code, token, n, given)),
    sendWords: (from: number, words: readonly string[]) =>
      move((token) => calls.sendRaceWords(code, token, from, words)),
    rematch: () => move((token) => calls.requestRematch(code, token)),
    leave,
  };
}

/** The room's calls a game makes. */
export type RoomCalls = Omit<ReturnType<typeof useVersusRoom>, "state">;
