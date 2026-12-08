import {
  dailyDraw,
  dailyWords,
} from "@fluency-arcade/core/features/daily/daily";
import { keepOnly } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { answered } from "@fluency-arcade/core/game/answer";
import { duelReducer, initialDuel } from "@fluency-arcade/core/game/duel";
import {
  type DueCard,
  dueIdsOf,
} from "@fluency-arcade/core/game/fsrs/dueCards";
import { promptKindsOf } from "@fluency-arcade/core/game/minigames/shared/ids";
import type {
  MinigameOptions,
  RoundDraw,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import { getBest, recordBest } from "@/features/account/progress";
import {
  loadDueOrOffline,
  loadMissedOrOffline,
  newDuelId,
  sendDuel,
} from "@/features/duel/history";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";

import type { Minigame } from "./types";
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
 * A practice duel (accounts only) deals only the items in `practice` (the
 * missed items, read with the page so they are there before START, or
 * FOCUS TODAY's focus items), any tier, and keeps
 * no best score; its rounds still go into word history.
 *
 * A daily challenge (accounts only) asks the day's fixed set in order and ends
 * after the last item; it keeps no best score either, and its rounds go into
 * word history.
 */
export function useDuel(
  pack: LanguagePack,
  minigame: Minigame,
  opts: MinigameOptions,
  practice: readonly string[] | null = null,
  daily: DailyRun | null = null,
) {
  const practising = practice != null;
  // Opens on the ready screen; START runs the countdown, then the first round.
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(minigame.sampleRound(pack, opts), {
      practice: practising,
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
      best: practising || daily ? null : getBest(pack.meta.id, minigame.id),
    });
  }, [pack.meta.id, minigame.id, practising, daily]);

  // The duel's draw order; each duel, play again included, starts a fresh one.
  const drawRef = useRef<RoundDraw | null>(null);
  // Whether a practice duel has dealt yet: its first deal is every practice item.
  const practisedRef = useRef(false);
  // The missed list as loaded, until the reducer's copy is in state.
  const loadedMissedRef = useRef<string[] | null>(null);
  // The account's due items in this duel's prompt kinds, most at risk first:
  // the draw works them in early (ADR 0027). Null for a guest.
  const dueRef = useRef<string[] | null>(null);
  const { direction } = opts;
  const drawsDue = !practising && !daily;

  /** Keeps the due items read, and works them into the draw under way. */
  const workInDue = (cards: DueCard[] | null) => {
    const ids = cards && dueIdsOf(cards, promptKindsOf(minigame.id, direction));

    dueRef.current = ids;

    if (ids?.length) {
      drawRef.current?.workIn(ids);
    }
  };
  const workInDueFromEffect = useEffectEvent(workInDue);

  // If the due cards arrive after the first round, the draw works them in from then on.
  useEffect(() => {
    if (!drawsDue) {
      return;
    }

    let live = true;
    const load = async () => {
      const cards = await loadDueOrOffline(pack.meta.id);

      // Offline (undefined): a plain shuffle this time.
      if (live && cards !== undefined) {
        workInDueFromEffect(cards);
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [pack.meta.id, minigame, direction, drawsDue]);

  // Items last missed in this prompt kind, for comebacks (accounts only).
  // Play again carries the list on from the duel's rounds instead of reloading.
  useEffect(() => {
    let live = true;
    // A minigame that picks its direction per round works in what was missed either way.
    const load = async () => {
      const lists = await loadMissedOrOffline(
        pack.meta.id,
        promptKindsOf(minigame.id, direction),
      );

      // Offline (undefined): no comebacks this time.
      if (!live || lists === undefined) {
        return;
      }

      const itemIds = lists ? [...new Set(Object.values(lists).flat())] : null;

      loadedMissedRef.current = itemIds;
      dispatch({ type: "loadLastMissed", itemIds });
    };

    void load();

    return () => {
      live = false;
    };
  }, [pack.meta.id, minigame, direction]);

  useEffect(() => {
    // Every solo score is offered; progress sends it if it may be a new best.
    if (state.phase === "gameOver" && !practising && !daily) {
      recordBest(pack.meta.id, minigame.id, state.score);
    }
  }, [state.phase, state.score, pack.meta.id, minigame.id, practising, daily]);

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
    const over = stateRef.current.phase === "gameOver";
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

      // Play again draws from the due cards as this duel left them.
      if (over && drawsDue) {
        const cards = await loadDueOrOffline(pack.meta.id);

        if (cards !== undefined) {
          workInDue(cards);
        }
      }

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
   * A fresh draw order for a new duel, with the due items worked in early. A
   * practice duel deals only its items, all of them the first time (FOCUS
   * TODAY's include LEARNING items never missed); play again leaves out those
   * answered right since, until every one has been, then deals them all again.
   */
  const startDraw = () => {
    if (daily) {
      return dailyDraw(pack, daily.day);
    }

    const missed = stateRef.current.lastMissed ?? loadedMissedRef.current;

    if (practice && minigame.startPracticeDraw) {
      const left =
        practisedRef.current && missed ? keepOnly(practice, missed) : [];

      practisedRef.current = true;

      return minigame.startPracticeDraw(
        pack,
        opts,
        left.length ? left : practice,
      );
    }

    const draw = minigame.startDraw(pack, opts);
    const due = dueRef.current;

    if (due?.length) {
      draw.workIn(due);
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

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  /** START on the ready screen, or play again after game over. */
  const start = () => dispatch({ type: "countdown" });

  const submit = (answer: string, itemId?: string) => {
    dispatch(answered(pack, minigame, stateRef.current.round, answer, itemId));
  };

  /** Listening: the round's word has been said once. */
  const spoken = () => dispatch({ type: "spoken" });

  return { state, fuseLit, settled, start, submit, spoken };
}
