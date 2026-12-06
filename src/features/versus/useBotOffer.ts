import { useEffect, useState } from "react";

import { VERSUS } from "@/config/game";

/**
 * Whether FIND OPPONENT has searched long enough to offer PLAY A BOT:
 * `botOfferMs` after the waiting screen first shows while `searching` (a
 * reload starts the count again). The search goes on while it shows.
 */
export function useBotOffer(searching: boolean) {
  const [offered, setOffered] = useState(false);

  useEffect(() => {
    if (!searching) {
      return;
    }

    const id = window.setTimeout(() => {
      setOffered(true);
    }, VERSUS.botOfferMs);

    return () => {
      window.clearTimeout(id);
    };
  }, [searching]);

  return searching && offered;
}
