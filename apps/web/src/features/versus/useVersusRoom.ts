import { VERSUS } from "@fluency-arcade/core/config/game";
import {
  isRoomView,
  matchEnded,
  type RoomError,
  type RoomSnapshot,
  type RoomView,
  type Seat,
  SEAT_TOKEN_HEADER,
} from "@fluency-arcade/core/features/versus/versus";
import type { RoomChoice } from "@fluency-arcade/core/features/versus/versusRounds";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import {
  answerRound,
  joinRoom,
  leaveRoom,
  listenToken,
  requestRematch,
  sawMatchEnd,
  sendRaceWords,
} from "@/features/versus/server/versus";
import { changeRoomSettings } from "@/features/versus/server/versusSettings";
import { listenToRoom } from "@/features/versus/versusChannel";
import { keepSeat, readSeat } from "@/features/versus/versusSeat";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";

/** How often the room is asked for while the live connection is down. */
const POLL_MS = 2_000;
/** Least time between two catch-up asks (a round past its deadline, a late next round). */
const NUDGE_MS = 400;

/** What FIND OPPONENT searched with: the open room's pack and settings. */
export type SearchSettings = RoomChoice & { packId: string };

export type VersusRoomState =
  | { status: "loading" }
  | { status: "error"; error: RoomError | "failed" }
  | { status: "ready"; seat: Seat; snapshot: RoomSnapshot }
  /** An open room nobody turned up to has expired; SEARCH AGAIN uses `search`. */
  | { status: "expired"; search: SearchSettings };

/**
 * One join per code per page load, so a remount (React's strict mode) doesn't
 * take the seat twice. Hand-rolled: a join takes a seat, so it is a mutation,
 * and TanStack Query's mutations don't share one call between two mounts;
 * holding the promise here does, and a failed join is dropped so a retry asks again.
 */
const joins = new Map<string, ReturnType<typeof joinRoom>>();

async function seatToken(
  code: string,
): Promise<{ token: string } | { error: RoomError }> {
  const held = readSeat(code);

  if (held) {
    return { token: held };
  }

  let join = joins.get(code);

  if (!join) {
    join = joinRoom(code);
    joins.set(code, join);
  }

  const result = await join;

  if (!result.ok) {
    joins.delete(code);

    return { error: result.error };
  }

  keepSeat(code, result.token);

  return { token: result.token };
}

/**
 * The room as it stands for this seat, from the room's route handler: a
 * plain request, so a poll never waits in the server-action queue in front
 * of an answer, nor an answer behind a poll.
 */
async function roomState(code: string, token: string): Promise<RoomView> {
  const res = await fetch(`/api/versus/${encodeURIComponent(code)}`, {
    headers: { [SEAT_TOKEN_HEADER]: token },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Room request failed: ${String(res.status)}`);
  }

  const view: unknown = await res.json();

  if (!isRoomView(view)) {
    throw new Error("Room request answered something else");
  }

  return view;
}

/**
 * The browser's side of a versus room (ADR 0012): takes or retakes this tab's
 * seat, listens for the server's snapshots on Ably (present there, so the
 * server knows it is still here), and sends answers, rematch asks, settings
 * changes and leaving. The newest snapshot wins; `now` is the server's clock as best this
 * tab knows it.
 */
export function useVersusRoom(code: string) {
  const router = useRouter();
  const [state, setState] = useState<VersusRoomState>({ status: "loading" });
  // The newest open room's snapshot, so its expiry reads as "Nobody turned up", not a missing room.
  const openRef = useRef<RoomSnapshot | null>(null);
  const tokenRef = useRef<string | null>(null);
  const seqRef = useRef(-1);
  const offsetRef = useRef(0);
  const seatRef = useRef<Seat | null>(null);
  const [live, setLive] = useState(false);
  const queryClient = useQueryClient();
  // Whether the newest snapshot's match had ended, so its end is seen once.
  const endedRef = useRef(false);

  const clearWordbook = async () => {
    const token = tokenRef.current;

    if (!token) {
      return;
    }

    try {
      await sawMatchEnd(code, token);
    } catch {
      // Offline: the Wordbook catches up when its cached page goes stale.
    }
  };

  const apply = (view: RoomView) => {
    if (!view.ok) {
      const open = openRef.current;

      if (view.error === "moved") {
        // Paired with an older open room: this seat is in that room now.
        keepSeat(view.code, view.token, true);
        router.replace(`/versus/${view.code}`);
      } else if (view.error === "missing" && open) {
        const { packId, minigame, random, direction, difficulty, raceText } =
          open;

        setState({
          status: "expired",
          search: {
            packId,
            minigame,
            random,
            direction,
            difficulty,
            raceText,
          },
        });
      } else {
        setState({ status: "error", error: view.error });
      }

      return;
    }

    if (view.snapshot.seq < seqRef.current) {
      return;
    }

    openRef.current = view.snapshot.open ? view.snapshot : null;

    const ended = matchEnded(view.snapshot);

    if (ended && !endedRef.current) {
      // The match's rounds are in word history: the Wordbook's rows ask
      // again, and the server drops the Wordbook this browser's router keeps.
      void queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] });
      void clearWordbook();
    }

    endedRef.current = ended;
    seqRef.current = view.snapshot.seq;
    seatRef.current = view.seat;
    offsetRef.current = view.snapshot.serverNow - Date.now();
    setState({ status: "ready", seat: view.seat, snapshot: view.snapshot });
  };

  const refresh = async () => {
    const token = tokenRef.current;

    if (!token) {
      return;
    }

    try {
      apply(await roomState(code, token));
    } catch {
      // Offline for a moment; the next ask catches up.
    }
  };

  // The effects below run on their own deps, not on these functions' identity.
  const applyFromEffect = useEffectEvent(apply);
  const refreshFromEffect = useEffectEvent(refresh);

  // Take or retake the seat, then load the room. In the browser, not the page's
  // render: the seat token lives in this tab's sessionStorage, and taking a seat writes.
  useEffect(() => {
    let current = true;
    // Two steps, so each checks `current` after its own wait.
    const show = async (token: string) => {
      const view = await roomState(code, token);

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
   * NUDGE_MS and one at a time (stacked asks swamped a slow server, #546),
   * dropping the rest, since the frame asks again. A hand-written throttle:
   * nothing installed has one.
   */
  const nudge = () => {
    if (!nudging.current && Date.now() - lastNudge.current >= NUDGE_MS) {
      lastNudge.current = Date.now();
      void ask();
    }
  };
  const snapshotFromEffect = useEffectEvent(() =>
    state.status === "ready" ? state.snapshot : null,
  );

  // Listen, and be present, once seated.
  const seated = state.status === "ready";

  useEffect(() => {
    if (!seated) {
      return;
    }

    return listenToRoom(
      code,
      () =>
        tokenRef.current
          ? listenToken(code, tokenRef.current)
          : Promise.resolve(null),
      {
        onSnapshot: (snapshot) => {
          if (seatRef.current) {
            applyFromEffect({ ok: true, seat: seatRef.current, snapshot });
          }
        },
        // The other seat's presence went: the server decides whether that
        // player has left. Not a nudge, so it always goes.
        onLeave: () => void refreshFromEffect(),
        onOpen: setLive,
        snapshot: snapshotFromEffect,
      },
    );
  }, [seated, code]);

  // Without the live connection, ask the server instead. A plain interval, not
  // TanStack Query's `refetchInterval`: snapshots also come from Ably and from
  // each action's reply, and `apply` keeps only the newest of all three by
  // `seq`, so a query cache would be a second copy to keep in step.
  useEffect(() => {
    if (!seated || live) {
      return;
    }

    const id = window.setInterval(() => void refreshFromEffect(), POLL_MS);

    return () => window.clearInterval(id);
  }, [seated, live]);

  // Waiting in an open room: ask now and then, so the server can pair this
  // waiter with an older open room, and so its expiry is seen.
  const searching = state.status === "ready" && state.snapshot.open;

  useEffect(() => {
    if (!searching) {
      return;
    }

    const id = window.setInterval(
      () => void refreshFromEffect(),
      VERSUS.searchRetryMs,
    );

    return () => window.clearInterval(id);
  }, [searching]);

  const submit = async (n: number, given: string) => {
    const token = tokenRef.current;

    if (!token) {
      return;
    }

    try {
      apply(await answerRound(code, token, n, given));
    } catch {
      void refresh();
    }
  };

  /** A Typing race seat's words finished since word `from`, as typed. */
  const sendWords = async (from: number, words: readonly string[]) => {
    const token = tokenRef.current;

    if (!token) {
      return;
    }

    try {
      apply(await sendRaceWords(code, token, from, words));
    } catch {
      void refresh();
    }
  };

  const rematch = async () => {
    const token = tokenRef.current;

    if (!token) {
      return;
    }

    try {
      apply(await requestRematch(code, token));
    } catch {
      void refresh();
    }
  };

  /** PLAYER 1 changes the room's game, difficulty and direction. */
  const changeSettings = async (settings: RoomChoice) => {
    const token = tokenRef.current;

    if (!token) {
      return;
    }

    try {
      apply(await changeRoomSettings(code, token, settings));
    } catch {
      void refresh();
    }
  };

  /** Leaves the room for good (MENU): before the match is won, that loses it. */
  const leave = () => {
    const token = tokenRef.current;

    if (!token) {
      return;
    }

    const send = async () => {
      try {
        await leaveRoom(code, token);
      } catch {
        // Offline: the rival's presence check finds this seat gone instead.
      }
    };

    void send();
  };

  const now = () => Date.now() + offsetRef.current;

  return {
    state,
    now,
    submit,
    sendWords,
    nudge,
    rematch,
    changeSettings,
    leave,
  };
}
