import { GAUNTLET } from "@fluency-arcade/core/config/game";
import {
  type GauntletDraw,
  type GauntletMode,
  newRun,
  startGauntletDraw,
} from "@fluency-arcade/core/features/gauntlet/gauntlet";
import { answered } from "@fluency-arcade/core/game/answer";
import { duelReducer, initialDuel } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import { useSoloDuelSounds } from "@/features/sound/useSoloDuelSounds";
import {
  MINIGAME_RULES,
  type MobileRoundMinigameId,
} from "@/game/minigames/mobileMinigames";
import { useRoundClock } from "@/game/useRoundClock";

import { saveRun } from "./gauntletReads";

/** Every round of a run asks in one direction, at the first rung's difficulty for the ready screen's sample. */
const OPTS = { direction: GAUNTLET.direction, difficulty: "easy" } as const;

/**
 * A Gauntlet run on this device: core's duel reducer and run draw on the
 * shared round clock, a random minigame each round from `games` (fixed for
 * the screen's life), each round's start band, its sound effects, and at
 * game over the run saved to a signed-in account (ADR 0008). Every rule is
 * core's. `best` is the account's best run in this mode, null for a guest
 * and until it is read. Its rounds don't reach word history yet.
 */
export function useGauntlet(
  pack: LanguagePack,
  games: readonly MobileRoundMinigameId[],
  mode: GauntletMode,
  best: number | null,
  signedIn: boolean,
) {
  const [runGames] = useState(games);
  const firstGame = runGames.at(0) ?? "word-strike";
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(MINIGAME_RULES[firstGame].sampleRound(pack, OPTS), {
      gauntlet: newRun(mode),
    }),
  );
  // The run's draw; each run, START AGAIN included, starts a fresh one.
  const drawRef = useRef<GauntletDraw | null>(null);
  // The run being played, by when it started, until it is saved at game over.
  const unsaved = useRef<number | null>(null);
  const queryClient = useQueryClient();

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  // A run is saved once, at game over only, as on the web: one left mid-run isn't.
  const save = useEffectEvent(() => {
    if (!signedIn || unsaved.current !== state.startedAt) {
      return;
    }

    unsaved.current = null;
    void saveRun(queryClient, {
      packId: pack.meta.id,
      mode,
      rounds: state.score,
    });
  });

  useEffect(() => {
    if (state.phase === "gameOver") {
      save();
    }
  }, [state.phase]);

  // GO: a fresh draw and the first round.
  const begin = () => {
    const draw = startGauntletDraw(
      pack,
      runGames.map((game) => MINIGAME_RULES[game]),
    );
    const { game, round } = draw.next(1);

    const at = performance.now();

    drawRef.current = draw;
    unsaved.current = at;
    dispatch({ type: "start", round, game, at });
  };

  const advance = () => {
    const draw = drawRef.current;

    if (!draw) {
      return;
    }

    const last = state.rounds.at(-1);

    // Matching pairs locks a right pair in, and ends a board on a wrong one.
    if (last) {
      draw.settle(last.round, last.reason);
    }

    const { game, round } = draw.next((state.gauntlet?.round ?? 0) + 1);

    dispatch({ type: "next", round, game, at: performance.now() });
  };

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  useSoloDuelSounds(state, fuseLit);

  // Each round's start band shows for a moment before the round and its fuse.
  const intro = state.phase === "playing" && state.gauntlet?.intro === true;
  const roundNo = state.gauntlet?.round;

  useEffect(() => {
    if (!intro) {
      return;
    }

    const t = setTimeout(
      () => dispatch({ type: "introDone", at: performance.now() }),
      GAUNTLET.introMs,
    );

    return () => clearTimeout(t);
  }, [intro, roundNo]);

  /** The minigame of the round being played; the first of the run's games before it starts. */
  const minigameId =
    runGames.find((game) => game === state.gauntlet?.game) ?? firstGame;

  /** START on the ready screen, or START AGAIN after game over. */
  const start = () => dispatch({ type: "countdown" });

  /** `itemId` is the item the answer is for, when the player chose it (Matching pairs). */
  const submit = (answer: string, itemId?: string) =>
    dispatch(
      answered(pack, MINIGAME_RULES[minigameId], state.round, answer, itemId),
    );

  /** Listening: the round's word has been said once. */
  const spoken = () => dispatch({ type: "spoken" });

  return { state, minigameId, fuseLit, start, submit, spoken };
}
