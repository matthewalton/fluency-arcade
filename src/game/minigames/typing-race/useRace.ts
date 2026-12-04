import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
} from "react";

import { RACE, RULES } from "@/config/game";
import { getBest, recordBest } from "@/features/account/progress";
import { loadMissed, newDuelId, sendRecord } from "@/features/duel/history";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";
import type { Difficulty } from "@/game/types";
import type { LanguagePack } from "@/packs/types";

import { initialRace, raceReducer, raceScore } from "./race";
import { raceRecord } from "./raceRounds";
import {
  dealAhead,
  type RaceDraw,
  racePool,
  type RaceText,
  startRaceDraw,
} from "./raceText";
import { splitTyped } from "./raceWord";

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
  // Whether this run's send to word history has finished (also true for a guest, which sends nothing).
  const [settled, setSettled] = useState(false);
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
      try {
        const lists = await loadMissed(packId, ["typing"]);

        if (!live || !lists) {
          return;
        }

        const itemIds = [...new Set(Object.values(lists).flat())];

        missedRef.current = itemIds;
        drawRef.current?.workIn(itemIds);
      } catch {
        // Offline: this run deals no missed items early.
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId]);

  // GO: a fresh draw, run id and clock, and the first stretch of text.
  const begin = useCallback(() => {
    const draw = startRaceDraw(racePool(pack, text, difficulty));

    if (missedRef.current?.length) {
      draw.workIn(missedRef.current);
    }

    drawRef.current = draw;
    runIdRef.current = newDuelId();
    setSettled(false);
    setSecondsLeft(RACE.runMs / 1000);
    dispatch({
      type: "start",
      pieces: dealAhead(draw, RACE.wordsAhead),
      at: performance.now(),
    });
  }, [pack, text, difficulty]);

  useEffect(() => {
    if (phase !== "countdown") {
      return;
    }

    const t = window.setTimeout(
      () => (count > 0 ? dispatch({ type: "tick" }) : begin()),
      count > 0 ? RULES.countdownBeatMs : RULES.countdownGoMs,
    );

    return () => window.clearTimeout(t);
  }, [phase, count, begin]);

  // The clock runs from the first moment the player can type, not their first key.
  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    const end = startedAt + RACE.runMs;
    const id = window.setInterval(() => {
      const left = end - performance.now();

      setSecondsLeft(Math.max(0, Math.ceil(left / 1000)));

      if (left <= 0) {
        window.clearInterval(id);
        dispatch({ type: "timeUp" });
      }
    }, 100);

    return () => window.clearInterval(id);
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
  const send = useCallback(() => {
    const id = runIdRef.current;

    if (!id) {
      return;
    }

    runIdRef.current = null;
    const record = raceRecord(id, packId, stateRef.current, performance.now());
    const settle = async () => {
      await sendRecord(record);
      setSettled(true);
      // The Wordbook's open rows ask the round log again for this run's words.
      await queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] });
    };

    void settle();
  }, [packId, queryClient]);
  const sendOnLeave = useEffectEvent(send);

  useEffect(() => {
    if (phase === "gameOver") {
      send();
    }
  }, [phase, send]);

  // Leaving mid-run (BACK) unmounts the screen; a closed tab loses it.
  useEffect(() => () => sendOnLeave(), []);

  /** START on the ready screen, or play again after game over. */
  const start = useCallback(() => dispatch({ type: "countdown" }), []);

  /**
   * What the input holds now; returns the word still being typed, which the
   * input keeps once the words before a space are finished. More text is
   * dealt whenever fewer than half a deal's words are left ahead.
   */
  const type = useCallback((value: string, composing: string): string => {
    const { finished, rest } = splitTyped(value, composing);
    const { words, done } = stateRef.current;
    const draw = drawRef.current;

    if (
      draw &&
      words.length - done.length - finished.length < RACE.wordsAhead / 2
    ) {
      dispatch({ type: "deal", pieces: dealAhead(draw, RACE.wordsAhead) });
    }

    dispatch({ type: "input", value, composing, at: performance.now() });

    return rest;
  }, []);

  /** Enter finishes the word typed so far, as Space does. */
  const enter = useCallback(
    () => dispatch({ type: "enter", at: performance.now() }),
    [],
  );

  return { state, secondsLeft, settled, start, type, enter };
}
