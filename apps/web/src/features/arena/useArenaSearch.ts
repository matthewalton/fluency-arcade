import { ARENA } from "@fluency-arcade/core/config/game";
import { listenToChannel } from "@fluency-arcade/core/lib/realtimeLine";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { BROWSER_LINE } from "@/lib/browserLine";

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
  /**
   * An ask still on its way. Next.js runs a page's server actions one at a
   * time, so asks sent faster than the server answers would queue up ahead
   * of the channel's grant, and this player would never show as present.
   */
  const asking = useRef(false);
  /** Whether this page still searches: false once the player has left it (CANCEL, BACK or any other way). */
  const live = useRef(false);

  const ask = async () => {
    if (asking.current) {
      return;
    }

    asking.current = true;

    // A catch, not `finally`: the React Compiler can't compile `finally`.
    let found: ArenaSearch | null = null;

    try {
      found = await findArenaRival({ packId, waiting: waiting.current });
    } catch {
      found = null;
    }

    asking.current = false;
    land(found);
  };

  /** Takes in an ask's answer: the search so far, or the match once paired. */
  const land = (found: ArenaSearch | null) => {
    // An answer that lands after the player left: never pull them back into
    // a match, and cancel the waiting match an ask in flight made.
    if (!live.current) {
      if (found && !found.paired) {
        void arenaLeave(found.matchId);
      }

      return;
    }

    if (!found) {
      setFailed(true);

      return;
    }

    waiting.current = found.matchId;
    // `since` on this browser's clock, which may be off from the server's.
    setSearch({ ...found, since: found.since - found.serverNow + Date.now() });

    if (found.paired && !paired.current) {
      paired.current = true;
      router.replace(`/arena/${found.matchId}`);
    }
  };
  const askFromEffect = useEffectEvent(ask);

  useEffect(() => {
    live.current = true;
    // The first ask waits a beat like every later one: no state is set during the effect.
    const start = window.setTimeout(() => void askFromEffect(), 0);
    const retry = window.setInterval(
      () => void askFromEffect(),
      ARENA.searchRetryMs,
    );

    return () => {
      live.current = false;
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

    return listenToChannel(
      arenaChannel(matchId),
      () => arenaListen(matchId),
      {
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
      },
      BROWSER_LINE,
    );
  }, [matchId, search?.paired]);

  /** Asks again after a failed search. */
  const retry = () => {
    setFailed(false);
    void ask();
  };

  return { search, failed, retry };
}
