import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import { getBest, recordBest } from "@/features/account/progress";
import {
  loadMissedOrOffline,
  newDuelId,
  sendDuel,
} from "@/features/duel/history";
import { keepOnly } from "@/features/wordbook/wordbookFilter";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";
import { promptKindsOf } from "@/game/minigames";
import type { LanguagePack } from "@/packs/types";

import { dailyDraw, dailyWords } from "../features/daily/daily";
import { answered } from "./answer";
import { duelReducer, initialDuel } from "./duel";
import type { Minigame, MinigameOptions, RoundDraw } from "./types";
import { useRoundClock } from "./useRoundClock";

/** The day's set a daily challenge asks (`dailyWords`). */
export interface DailyRun {
  day: string;
}

/**
 * Solo duel controller: wires the pure reducer to timers, the CPU rival, best
 * scores and word history (accounts only). A versus controller would replace the fuse/CPU part
 * with server messages while reusing `duelReducer` and the same screen.
 *
 * A practice duel (accounts only) deals only the missed items, any tier, and
 * keeps no best score; its rounds still go into word history. A filtered
 * Wordbook hands it `practiceOnly`, and it deals only missed items in that list.
 *
 * A daily challenge (accounts only) asks the day's fixed set in order and ends
 * after the last item; it keeps no best score either, and its rounds go into
 * word history.
 */
export function useDuel(
  pack: LanguagePack,
  minigame: Minigame,
  opts: MinigameOptions,
  practice = false,
  daily: DailyRun | null = null,
  practiceOnly: readonly string[] | null = null,
) {
  // Opens on the ready screen; START runs the countdown, then the first round.
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(minigame.sampleRound(pack, opts), {
      practice,
      dailyTotal: daily && dailyWords(pack, daily.day).length,
      minigame: minigame.id,
    }),
  );
  // Whether this duel's send to word history has finished (also true for a guest, which sends nothing).
  const [settled, setSettled] = useState(false);

  // Best score for this pack + minigame; a practice duel has none.
  useEffect(() => {
    dispatch({
      type: "loadBest",
      best: practice || daily ? null : getBest(pack.meta.id, minigame.id),
    });
  }, [pack.meta.id, minigame.id, practice, daily]);

  // The duel's draw order; each duel, play again included, starts a fresh one.
  const drawRef = useRef<RoundDraw | null>(null);
  // The missed list as loaded, until the reducer's copy is in state.
  const loadedMissedRef = useRef<string[] | null>(null);
  // That load (it never rejects): a practice duel deals only the missed
  // items, so its GO waits for it to settle.
  const missedLoadRef = useRef<Promise<void> | null>(null);

  // Items last missed in this prompt kind, for comebacks and the draw order
  // (accounts only). Play again carries the list on from the duel's rounds
  // instead of reloading. If it arrives after the first round, the draw
  // works the missed items in from then on.
  const { direction } = opts;

  useEffect(() => {
    let live = true;
    // A minigame that picks its direction per round works in what was missed either way.
    const load = async () => {
      const lists = await loadMissedOrOffline(
        pack.meta.id,
        promptKindsOf(minigame, direction),
      );

      // Offline (undefined): no comebacks this time.
      if (!live || lists === undefined) {
        return;
      }

      const itemIds = lists ? [...new Set(Object.values(lists).flat())] : null;

      loadedMissedRef.current = itemIds;

      if (itemIds?.length) {
        drawRef.current?.workIn(itemIds);
      }

      dispatch({ type: "loadLastMissed", itemIds });
    };

    missedLoadRef.current = load();

    return () => {
      live = false;
    };
  }, [pack.meta.id, minigame, direction]);

  useEffect(() => {
    // Every solo score is offered; progress sends it if it may be a new best.
    if (state.phase === "gameOver" && !practice && !daily) {
      recordBest(pack.meta.id, minigame.id, state.score);
    }
  }, [state.phase, state.score, pack.meta.id, minigame.id, practice, daily]);

  // Word history: each duel is sent once, at game over or when the player
  // leaves it (ADR 0008). The id is set when the first prompt shows and
  // cleared once sent.
  const queryClient = useQueryClient();
  const duelIdRef = useRef<string | null>(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const send = () => {
    const id = duelIdRef.current;

    if (!id) {
      return;
    }

    duelIdRef.current = null;
    const meta = {
      packId: pack.meta.id,
      minigameId: minigame.id,
      direction: minigame.usesDirection ? opts.direction : null,
      daily: daily ?? undefined,
    };
    // `settled` tells a daily challenge's game over that its streak is in. sendDuel never rejects.
    const settle = async () => {
      await sendDuel(id, meta, stateRef.current, performance.now());
      setSettled(true);
      // The Wordbook's open rows ask the round log again for this duel's answers.
      await queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] });
    };

    void settle();
  };
  const sendFromEffect = useEffectEvent(send);

  useEffect(() => {
    if (state.phase === "gameOver") {
      sendFromEffect();
    }
  }, [state.phase]);

  // Leaving mid-duel (MENU) unmounts the duel; a closed tab loses it.
  useEffect(() => () => sendFromEffect(), []);

  /**
   * A fresh draw order for a new duel, with the missed items fixed as the duel
   * starts. A practice duel deals only those; should none have loaded, it
   * falls back to the usual draw rather than having nothing to ask.
   */
  const startDraw = () => {
    if (daily) {
      return dailyDraw(pack, daily.day);
    }

    const missed = stateRef.current.lastMissed ?? loadedMissedRef.current;
    const practiceItems =
      practice && missed
        ? (minigame.practiceItems?.(
            pack,
            practiceOnly ? keepOnly(missed, practiceOnly) : missed,
          ) ?? [])
        : [];

    if (practiceItems.length && minigame.startPracticeDraw) {
      return minigame.startPracticeDraw(pack, opts, practiceItems);
    }

    const draw = minigame.startDraw(pack, opts);

    if (missed?.length) {
      draw.workIn(missed);
    }

    return draw;
  };

  const advance = () => {
    const draw = drawRef.current ?? startDraw();

    drawRef.current = draw;
    const last = stateRef.current.rounds.at(-1);

    if (last) {
      draw.settle?.(last.round, last.reason);
    }

    dispatch({
      type: "next",
      round: draw.next(),
      at: performance.now(),
    });
  };

  // GO: a fresh draw order and duel id, and the first round.
  const begin = () => {
    duelIdRef.current = newDuelId();
    setSettled(false);
    drawRef.current = startDraw();
    dispatch({
      type: "start",
      round: drawRef.current.next(),
      at: performance.now(),
    });
  };

  /** GO; a practice duel deals once its missed items have loaded (at once when they already have). */
  const beginWhenReady = () => {
    const loading = missedLoadRef.current;

    if (practice && !daily && loading) {
      const beginAfter = async () => {
        await loading;
        begin();
      };

      void beginAfter();

      return;
    }

    begin();
  };

  const fuseLit = useRoundClock({
    state,
    dispatch,
    begin: beginWhenReady,
    advance,
  });

  /** START on the ready screen, or play again after game over. */
  const start = () => dispatch({ type: "countdown" });

  const submit = (answer: string, itemId?: string) => {
    dispatch(answered(pack, minigame, stateRef.current.round, answer, itemId));
  };

  /** Listening: the round's word has been said once. */
  const spoken = () => dispatch({ type: "spoken" });

  return { state, fuseLit, settled, start, submit, spoken };
}
