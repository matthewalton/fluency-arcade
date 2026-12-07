import { ARENA } from "@fluency-arcade/core/config/game";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { listenToChannel } from "@/lib/realtimeLine";

import { arenaChannel } from "./arena";
import { arenaLeave, arenaListen } from "./server/arenaActions";
import { type ArenaSearch, findArenaRival } from "./server/arenaSearch";

/**
 * FIND OPPONENT in the browser (#418): searches as soon as the Arena page
 * opens, asks again every `ARENA.searchRetryMs` as the rating range widens
 * (and at once when the server pings the waiting match), and is present on
 * the waiting match's channel so searchers know this player is still here.
 * Paired, it opens the match. Leaving the page any way cancels the search;
 * it never times out (#418's Decisions).
 */
export function useArenaSearch(packId: string) {
  const router = useRouter();
  const [search, setSearch] = useState<ArenaSearch | null>(null);
  const [failed, setFailed] = useState(false);
  const waiting = useRef<string | null>(null);
  const paired = useRef(false);

  const ask = async () => {
    try {
      const found = await findArenaRival({ packId, waiting: waiting.current });

      if (!found) {
        setFailed(true);

        return;
      }

      waiting.current = found.matchId;
      setSearch(found);

      if (found.paired && !paired.current) {
        paired.current = true;
        router.replace(`/arena/${found.matchId}`);
      }
    } catch {
      setFailed(true);
    }
  };
  const askFromEffect = useEffectEvent(ask);

  useEffect(() => {
    // The first ask waits a beat like every later one: no state is set during the effect.
    const start = window.setTimeout(() => void askFromEffect(), 0);
    const retry = window.setInterval(
      () => void askFromEffect(),
      ARENA.searchRetryMs,
    );

    return () => {
      window.clearTimeout(start);
      window.clearInterval(retry);

      // Gone before a rival sat: the search is cancelled.
      if (waiting.current && !paired.current) {
        void arenaLeave(waiting.current);
      }
    };
  }, [packId]);

  const matchId = search?.matchId ?? null;

  useEffect(() => {
    if (!matchId || search?.paired) {
      return;
    }

    return listenToChannel(arenaChannel(matchId), () => arenaListen(matchId), {
      onMessage: (name) => {
        // A rival took the seat: open the match now, not at the next retry.
        if (name === "match") {
          void askFromEffect();
        }
      },
      onLeave: () => {},
      onOpen: () => {},
      // A searcher not seen on the channel isn't paired; the retries carry on.
      onFault: () => {},
    });
  }, [matchId, search?.paired]);

  /** Asks again after a failed search. */
  const retry = () => {
    setFailed(false);
    void ask();
  };

  return { search, failed, retry };
}
