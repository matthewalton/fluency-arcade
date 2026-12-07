import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { type DuelMeta, saveDuel } from "./accountSaves";

/**
 * Sends a signed-in account's solo duel to the server once, at game over or
 * when the player leaves it mid-duel (ADR 0008). A guest's duel, and one with
 * no round played, sends nothing. Answers whether the duel on screen was
 * sent: undefined until its send has finished (and for a duel never sent),
 * false when it failed (offline).
 */
export function useSaveDuel(
  signedIn: boolean,
  meta: DuelMeta,
  state: DuelState,
): boolean | undefined {
  const queryClient = useQueryClient();
  // The duel last sent, by when it started: game over and leaving send it once.
  const sent = useRef<number | null>(null);
  // How the last send ended, by the duel it sent.
  const [ended, setEnded] = useState<{ game: number; kept: boolean }>();
  // False once the duel has left the screen: a send that ends later sets nothing.
  const live = useRef(true);

  const save = async () => {
    const game = state.startedAt;
    const kept = await saveDuel(queryClient, meta, state, performance.now());

    if (live.current) {
      setEnded({ game, kept });
    }
  };

  const send = useEffectEvent(() => {
    const unsent = sent.current !== state.startedAt;

    if (!signedIn || state.rounds.length === 0 || !unsent) {
      return;
    }

    sent.current = state.startedAt;
    void save();
  });

  useEffect(() => {
    if (state.phase === "gameOver") {
      send();
    }
  }, [state.phase]);

  // Leaving mid-duel (BACK) unmounts the duel; a closed app loses it.
  useEffect(
    () => () => {
      live.current = false;
      send();
    },
    [],
  );

  return ended?.game === state.startedAt ? ended.kept : undefined;
}
