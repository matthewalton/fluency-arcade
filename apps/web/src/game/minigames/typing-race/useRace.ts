import { RACE, RULES } from "@fluency-arcade/core/config/game";
import { missedIds } from "@fluency-arcade/core/features/coach/gameOverTip";
import {
  initialRace,
  raceReducer,
  raceScore,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { runsLow } from "@fluency-arcade/core/game/minigames/typing-race/raceInput";
import { raceRecord } from "@fluency-arcade/core/game/minigames/typing-race/raceRecord";
import { raceRounds } from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import {
  dealAhead,
  type RaceDraw,
  racePool,
  type RaceText,
  startRaceDraw,
} from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import { splitTyped } from "@fluency-arcade/core/game/minigames/typing-race/raceWord";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import { getBest, recordBest } from "@/features/account/progress";
import { usePrefetchGameOverReads } from "@/features/coach/usePrefetchGameOverReads";
import {
  loadMissedOrOffline,
  newDuelId,
  sendRecord,
} from "@/features/duel/history";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";

/**
 * A Typing race run's controller: wires the pure reducer to the countdown,
 * the one clock, the text's draw order, the best score and word history
 * (accounts only). Each run, play again included, deals a fresh draw.
 */
export function useRace(
  pack: LanguagePack,
  difficulty: Difficulty,
  text: RaceText,
) {
  const [state, dispatch] = useReducer(raceReducer, undefined, initialRace);
  // Whole seconds left on the clock: the HUD changes once a second, not every tick.
  const [secondsLeft, setSecondsLeft] = useState(RACE.runMs / 1000);
  const stateRef = useRef(state);
  const drawRef = useRef<RaceDraw | null>(null);
  // The account's missed Typing race items, worked in early (ADR 0010); null for a guest or while loading.
  const missedRef = useRef<string[] | null>(null);
  const runIdRef = useRef<string | null>(null);
  const packId = pack.meta.id;
  const { phase, count, startedAt } = state;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    dispatch({ type: "loadBest", best: getBest(packId, "typing-race") });
  }, [packId]);

  useEffect(() => {
    let live = true;
    const load = async () => {
      // Offline (undefined): this run deals no missed items early.
      const lists = await loadMissedOrOffline(packId, ["typing"]);

      if (!live || !lists) {
        return;
      }

      const itemIds = [...new Set(Object.values(lists).flat())];

      missedRef.current = itemIds;
      drawRef.current?.workIn(itemIds);
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId]);

  // GO: a fresh draw, run id and clock, and the first stretch of text.
  // Only the countdown's timeout calls it.
  const begin = useEffectEvent(() => {
    const draw = startRaceDraw(racePool(pack, text, difficulty));

    if (missedRef.current?.length) {
      draw.workIn(missedRef.current);
    }

    drawRef.current = draw;
    runIdRef.current = newDuelId();
    setSecondsLeft(RACE.runMs / 1000);
    dispatch({
      type: "start",
      pieces: dealAhead(draw, RACE.wordsAhead),
      at: performance.now(),
    });
  });

  useEffect(() => {
    if (phase !== "countdown") {
      return;
    }

    const t = window.setTimeout(
      () => (count > 0 ? dispatch({ type: "tick" }) : begin()),
      count > 0 ? RULES.countdownBeatMs : RULES.countdownGoMs,
    );

    return () => window.clearTimeout(t);
  }, [phase, count]);

  // A run has no last band: its missed items are final once their piece is
  // typed, so game over's tip is read each time a missed piece is finished,
  // before the run is sent.
  const tipRead = usePrefetchGameOverReads(
    packId,
    phase === "playing" ? missedIds(raceRounds(state)) : null,
    startedAt,
  );
  const holdForTip = useEffectEvent(() => tipRead(RACE.tipHoldMs));

  // The clock runs from the first moment the player can type, not their first key.
  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    let live = true;
    const end = startedAt + RACE.runMs;
    // At 0:00 the board holds (typing no longer counts) while a miss's read
    // is still on its way, so game over's strip is laid out at its tip's size.
    const finish = async () => {
      try {
        await holdForTip();
      } catch {
        // Never thrown: the reads fall back themselves.
      }

      if (live) {
        dispatch({ type: "timeUp" });
      }
    };
    const id = window.setInterval(() => {
      const left = end - performance.now();

      setSecondsLeft(Math.max(0, Math.ceil(left / 1000)));

      if (left <= 0) {
        window.clearInterval(id);
        void finish();
      }
    }, 100);

    return () => {
      live = false;
      window.clearInterval(id);
    };
  }, [phase, startedAt]);

  const { wpm } = raceScore(state);

  useEffect(() => {
    // Every run's WPM is offered; progress sends it if it may be a new best.
    if (phase === "gameOver") {
      recordBest(packId, "typing-race", wpm);
    }
  }, [phase, wpm, packId]);

  // Word history: each run is sent once, at game over or when the player
  // leaves it (ADR 0008). The id is set at GO and cleared once sent.
  const queryClient = useQueryClient();
  const send = () => {
    const id = runIdRef.current;

    if (!id) {
      return;
    }

    runIdRef.current = null;
    const record = raceRecord(id, packId, stateRef.current, performance.now());
    const settle = async () => {
      await sendRecord(record);
      // The Wordbook's open rows ask the round log again for this run's words.
      await queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] });
    };

    void settle();
  };
  const sendFromEffect = useEffectEvent(send);

  useEffect(() => {
    if (phase === "gameOver") {
      sendFromEffect();
    }
  }, [phase]);

  // Leaving mid-run (BACK) unmounts the screen; a closed tab loses it.
  useEffect(() => () => sendFromEffect(), []);

  /** START on the ready screen, or play again after game over. */
  const start = () => dispatch({ type: "countdown" });

  /**
   * What the input holds now; returns the word still being typed, which the
   * input keeps once the words before a space are finished. More text is
   * dealt whenever fewer than half a deal's words are left ahead.
   */
  const type = (value: string, composing: string): string => {
    const draw = drawRef.current;

    if (draw && runsLow(stateRef.current, value, composing)) {
      dispatch({ type: "deal", pieces: dealAhead(draw, RACE.wordsAhead) });
    }

    dispatch({ type: "input", value, composing, at: performance.now() });

    return splitTyped(value, composing).rest;
  };

  /** Enter finishes the word typed so far, as Space does. */
  const enter = () => dispatch({ type: "enter", at: performance.now() });

  return { state, secondsLeft, start, type, enter };
}
