import type { DuelState } from "@fluency-arcade/core/game/duel";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { type DuelMeta, saveDuel } from "./accountSaves";

/**
 * Sends a signed-in account's solo game (a duel, a Typing race run or a
 * Wordbies run) to the server once, at game over or when the player leaves
 * it mid-game (ADR 0008), through `save` (`saveDuel`, `saveRace` or
 * `saveWordbies`). A guest's game, and one with no round played, sends
 * nothing. Answers whether the game on screen was sent: undefined until its
 * send has finished (and for a game never sent), false when it failed
 * (offline).
 */
export function useSaveGame(
  signedIn: boolean,
  game: { startedAt: number; played: boolean; over: boolean },
  save: (queryClient: QueryClient, endedAt: number) => Promise<boolean>,
): boolean | undefined {
  const queryClient = useQueryClient();
  // The game last sent, by when it started: game over and leaving send it once.
  const sent = useRef<number | null>(null);
  // How the last send ended, by the game it sent.
  const [ended, setEnded] = useState<{ game: number; kept: boolean }>();
  // False once the game has left the screen: a send that ends later sets nothing.
  const live = useRef(true);

  const settle = async () => {
    const started = game.startedAt;
    const kept = await save(queryClient, performance.now());

    if (live.current) {
      setEnded({ game: started, kept });
    }
  };

  const send = useEffectEvent(() => {
    const unsent = sent.current !== game.startedAt;

    if (!signedIn || !game.played || !unsent) {
      return;
    }

    sent.current = game.startedAt;
    void settle();
  });

  useEffect(() => {
    if (game.over) {
      send();
    }
  }, [game.over]);

  // Leaving mid-game (BACK) unmounts it; a closed app loses it.
  useEffect(
    () => () => {
      live.current = false;
      send();
    },
    [],
  );

  return ended?.game === game.startedAt ? ended.kept : undefined;
}

/** `useSaveGame` for a solo duel, a daily challenge's included. */
export const useSaveDuel = (
  signedIn: boolean,
  meta: DuelMeta,
  state: DuelState,
) =>
  useSaveGame(
    signedIn,
    {
      startedAt: state.startedAt,
      played: state.rounds.length > 0,
      over: state.phase === "gameOver",
    },
    (queryClient, endedAt) => saveDuel(queryClient, meta, state, endedAt),
  );
