import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
} from "react";

import { GAUNTLET } from "@/config/game";
import { recordRun } from "@/features/account/progress";
import {
  loadMissedOrOffline,
  newDuelId,
  sendRun,
} from "@/features/duel/history";
import type { MissedLists } from "@/features/study/missedLists";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";
import { promptKindsOf } from "@/game/minigames";
import type { LanguagePack } from "@/packs/types";

import { answered } from "../../game/answer";
import { duelReducer, initialDuel } from "../../game/duel";
import type { RoundMinigameId } from "../../game/minigames/shared/ids";
import type { Minigame } from "../../game/types";
import { useRoundClock } from "../../game/useRoundClock";
import {
  type GauntletDraw,
  type GauntletMode,
  newRun,
  startGauntletDraw,
} from "./gauntlet";

/** Every round of a run asks in one direction, at the first rung's difficulty for samples. */
const OPTS = { direction: GAUNTLET.direction, difficulty: "easy" } as const;

/**
 * A Gauntlet run's controller: the duel reducer and the shared round clock,
 * a random minigame each round from `games` (fixed for the screen's life),
 * each round's start band, and at game over the run saved to the account and
 * its rounds to word history (accounts only). `best` is the account's best
 * run in this mode; null for a guest.
 */
export function useGauntlet(
  pack: LanguagePack,
  games: readonly Minigame[],
  mode: GauntletMode,
  best: number | null,
) {
  const [runGames] = useState(games);
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(runGames[0].sampleRound(pack, OPTS), {
      gauntlet: newRun(mode),
    }),
  );
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  const minigameOf = useCallback(
    (id: RoundMinigameId | null | undefined) =>
      runGames.find((g) => g.id === id) ?? runGames[0],
    [runGames],
  );
  const drawRef = useRef<GauntletDraw | null>(null);
  const missedRef = useRef<MissedLists | null>(null);
  const missedOf = useCallback(
    (game: RoundMinigameId) => {
      const lists = missedRef.current;
      const kinds = promptKindsOf(minigameOf(game), GAUNTLET.direction);

      return [...new Set(kinds.flatMap((kind) => lists?.[kind] ?? []))];
    },
    [minigameOf],
  );

  // The account's missed items in every game's prompt kinds, worked in early
  // (ADR 0010), from the first round or whenever they arrive. None for a guest.
  useEffect(() => {
    let live = true;
    const load = async () => {
      const kinds = runGames.flatMap((g) =>
        promptKindsOf(g, GAUNTLET.direction),
      );
      // Offline (undefined): missed items aren't worked in early this run.
      const lists = await loadMissedOrOffline(pack.meta.id, [
        ...new Set(kinds),
      ]);

      if (live && lists) {
        missedRef.current = lists;
        drawRef.current?.workIn(missedOf);
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [pack.meta.id, runGames, missedOf]);

  const startDraw = useCallback(() => {
    const draw = startGauntletDraw(pack, runGames);

    draw.workIn(missedOf);

    return draw;
  }, [pack, runGames, missedOf]);

  // Word history: the run's rounds are sent once, at game over or when the
  // player leaves (ADR 0008); the run itself is saved at game over only.
  const queryClient = useQueryClient();
  const runIdRef = useRef<string | null>(null);
  const send = useCallback(() => {
    const id = runIdRef.current;

    if (!id) {
      return;
    }

    runIdRef.current = null;
    const run = stateRef.current;

    if (run.phase === "gameOver") {
      recordRun({ id, packId: pack.meta.id, mode, rounds: run.score });
    }

    const settle = async () => {
      await sendRun(pack.meta.id, run, performance.now(), (game) =>
        minigameOf(game).usesDirection ? GAUNTLET.direction : null,
      );
      // The Wordbook's open rows ask the round log again for this run's answers.
      await queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] });
    };

    void settle();
  }, [pack.meta.id, mode, minigameOf, queryClient]);
  const sendOnLeave = useEffectEvent(send);

  useEffect(() => {
    if (state.phase === "gameOver") {
      send();
    }
  }, [state.phase, send]);

  // Leaving mid-run (BACK) unmounts the run; a closed tab loses it.
  useEffect(() => () => sendOnLeave(), []);

  const advance = useCallback(() => {
    const draw = drawRef.current ?? startDraw();

    drawRef.current = draw;
    const { rounds, gauntlet } = stateRef.current;
    const last = rounds.at(-1);

    if (last) {
      draw.settle(last.round, last.reason);
    }

    const { game, round } = draw.next((gauntlet?.round ?? 0) + 1);

    dispatch({ type: "next", round, game, at: performance.now() });
  }, [startDraw]);

  // GO: a fresh draw and run id, and the first round.
  const begin = useCallback(() => {
    runIdRef.current = newDuelId();
    drawRef.current = startDraw();
    const { game, round } = drawRef.current.next(1);

    dispatch({ type: "start", round, game, at: performance.now() });
  }, [startDraw]);

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  // Each round's start band shows for a moment before the round and its fuse.
  const intro = state.phase === "playing" && state.gauntlet?.intro === true;
  const roundNo = state.gauntlet?.round;

  useEffect(() => {
    if (!intro) {
      return;
    }

    const t = window.setTimeout(
      () => dispatch({ type: "introDone", at: performance.now() }),
      GAUNTLET.introMs,
    );

    return () => window.clearTimeout(t);
  }, [intro, roundNo]);

  const minigame = minigameOf(state.gauntlet?.game);

  /** START on the ready screen, or START AGAIN after game over. */
  const start = useCallback(() => dispatch({ type: "countdown" }), []);
  const submit = useCallback(
    (answer: string, itemId?: string) => {
      dispatch(
        answered(pack, minigame, stateRef.current.round, answer, itemId),
      );
    },
    [pack, minigame],
  );
  /** Listening: the round's word has been said once. */
  const spoken = useCallback(() => dispatch({ type: "spoken" }), []);

  return { state, minigame, fuseLit, start, submit, spoken };
}
