import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef } from "react";

import { type DuelMeta, saveDuel } from "./accountSaves";

/**
 * Sends a signed-in account's solo duel to the server once, at game over or
 * when the player leaves it mid-duel (ADR 0008). A guest's duel, and one with
 * no round played, sends nothing.
 */
export function useSaveDuel(
  signedIn: boolean,
  meta: DuelMeta,
  state: DuelState,
) {
  const queryClient = useQueryClient();
  // The duel last sent, by when it started: game over and leaving send it once.
  const sent = useRef<number | null>(null);

  const send = useEffectEvent(() => {
    const unsent = sent.current !== state.startedAt;

    if (!signedIn || state.rounds.length === 0 || !unsent) {
      return;
    }

    sent.current = state.startedAt;
    void saveDuel(queryClient, meta, state, performance.now());
  });

  useEffect(() => {
    if (state.phase === "gameOver") {
      send();
    }
  }, [state.phase]);

  // Leaving mid-duel (BACK) unmounts the duel; a closed app loses it.
  useEffect(() => () => send(), []);
}
