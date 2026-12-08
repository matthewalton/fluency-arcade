import { listenToChannel } from "@fluency-arcade/core/lib/realtimeLine";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import * as Sentry from "@sentry/nextjs";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { useSpeaks } from "@/features/sound/useVoices";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";
import { BROWSER_LINE } from "@/lib/browserLine";

import {
  arenaChannel,
  arenaStatePath,
  type ArenaView,
  isArenaView,
} from "./arena";
import {
  arenaAnswer,
  arenaLeave,
  arenaListen,
  arenaRematch,
} from "./server/arenaActions";

/** The fallback read while the realtime line is down or a ping was missed. */
const POLL_MS = 2_000;
/** A nudge inside this of the last is dropped: the duel's frame asks again. */
const NUDGE_MS = 400;

/** The match as this player's browser holds it: gone (not theirs, or never paired), or their view. */
type ArenaMatchState =
  { status: "missing" } | { status: "ready"; view: ArenaView };

/** This player's view of the match from its route: null when it is not theirs, undefined when offline. */
async function readView(
  id: string,
  listens: boolean,
): Promise<ArenaView | null | undefined> {
  try {
    const res = await fetch(
      `${arenaStatePath(id)}?listens=${listens ? "1" : "0"}`,
      { cache: "no-store" },
    );
    const view: unknown = await res.json();

    return isArenaView(view) ? view : null;
  } catch {
    // Offline for now: the next poll or ping tries again.
    return undefined;
  }
}

/**
 * The browser's side of an Arena match (#418): starts from this player's view
 * as the page's render read it (`initial`, null when it isn't theirs), then
 * reads it again from the match's route as it moves on, listens on its channel (present there, so the server
 * knows they are still here) for the server's pings, polls as a fallback,
 * and sends answers, REMATCH and leaving. Once both press REMATCH it moves to
 * the new match.
 */
export function useArenaMatch(id: string, initial: ArenaView | null) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, setState] = useState<ArenaMatchState>(
    initial ? { status: "ready", view: initial } : { status: "missing" },
  );
  const offset = useRef(0);
  const ended = useRef(initial?.over != null);
  const packId = state.status === "ready" ? state.view.you.packId : null;
  // Listening is dealt only when this browser has a voice for the player's pack.
  const listens = useSpeaks(
    packId ? getPackShell(packId).meta.target.code : "",
  );

  const apply = (view: ArenaView | null) => {
    if (!view) {
      setState({ status: "missing" });

      return;
    }

    offset.current = view.serverNow - Date.now();

    // The Wordbook's word stats now hold this match's rounds.
    if (view.over && !ended.current) {
      void queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] });
    }

    ended.current = view.over != null;
    setState({ status: "ready", view });

    if (view.rematchId) {
      router.replace(`/arena/${view.rematchId}`);
    }
  };

  /**
   * A read still on its way, and how many reads were asked for. A slow
   * server answers a read in more than the poll's 2 seconds, so reads would
   * pile up and slow it further: one at a time, then one more if a ping or
   * poll came in while it was out.
   */
  const reading = useRef(false);
  const asked = useRef(0);

  const refresh = async () => {
    asked.current += 1;

    if (reading.current) {
      return;
    }

    reading.current = true;
    const before = asked.current;
    const view = await readView(id, listens);

    reading.current = false;

    if (view !== undefined) {
      apply(view);
    }

    if (asked.current !== before) {
      void refresh();
    }
  };
  const refreshFromEffect = useEffectEvent(refresh);
  /**
   * Starts from the server's render: its clock (the first poll takes off the
   * time the page took to arrive), and a read at once when no challenge has
   * been dealt yet (a match just paired), since only a read deals one.
   */
  const startFromEffect = useEffectEvent(() => {
    if (initial) {
      offset.current = initial.serverNow - Date.now();
    }

    if (initial && initial.rounds.length === 0) {
      void refresh();
    }
  });

  useEffect(() => {
    startFromEffect();
    const poll = window.setInterval(() => void refreshFromEffect(), POLL_MS);
    const stop = listenToChannel(
      arenaChannel(id),
      () => arenaListen(id),
      {
        onMessage: (name) => {
          if (name === "match") {
            void refreshFromEffect();
          }
        },
        // The rival may have gone: the server checks presence on the next read.
        onLeave: () => void refreshFromEffect(),
        onOpen: () => {},
        onFault: (fault, detail) => {
          Sentry.captureMessage(`arena Ably connection ${fault}`, {
            level: "error",
            tags: { area: "arena", kind: fault },
            extra: { ...detail },
          });
        },
      },
      BROWSER_LINE,
    );

    return () => {
      window.clearInterval(poll);
      stop();
    };
  }, [id]);

  const lastNudge = useRef(0);
  /** Asks the server to catch up (a fuse ran out). A hand-written throttle: nothing installed has one. */
  const nudge = () => {
    const t = Date.now();

    if (t - lastNudge.current >= NUDGE_MS) {
      lastNudge.current = t;
      void refresh();
    }
  };

  const submit = async (n: number, given: string) => {
    try {
      apply(await arenaAnswer({ matchId: id, n, given, listens }));
    } catch {
      void refresh();
    }
  };

  const rematch = async () => {
    try {
      apply(await arenaRematch(id));
    } catch {
      void refresh();
    }
  };

  /** Leaves the match for good (BACK): before it is won, that loses it. */
  const leave = () => {
    const send = async () => {
      try {
        await arenaLeave(id);
      } catch {
        // Gone either way: the rival's server read sees this seat leave presence.
      }
    };

    void send();
  };

  const now = () => Date.now() + offset.current;

  return { state, now, nudge, submit, rematch, leave };
}
