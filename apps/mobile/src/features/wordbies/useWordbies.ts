import { RULES } from "@fluency-arcade/core/config/game";
import {
  initialWordbies,
  wordbiesReducer,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { wordbiesSounds } from "@fluency-arcade/core/features/wordbies/wordbiesSounds";
import type {
  Difficulty,
  Direction,
  RoundDraw,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent, useReducer, useRef } from "react";
import { AppState } from "react-native";

import { usePlaySound } from "@/features/sound/usePlaySound";

import { runPauseAction } from "./wordbiesLayout";
import { answerAction, beatActions, wordbiesDraw } from "./wordbiesRun";

/** The run clock's beat: how often Wordbies are checked for arriving and the next one for setting off. */
const CLOCK_MS = 50;

/**
 * A Wordbies run's controller, the web's (`useWordbies`) on this device:
 * wires core's pure reducer to the countdown, the run clock, Word Strike's
 * draw and the app going to the background, which pauses the run. Each run,
 * play again included, deals a fresh draw. `best` is the account's best in
 * this pack, read before the run mounts; null for a guest. `missed` is the
 * account's missed items this way, worked in early (ADR 0010); undefined for
 * a guest, offline or while it is read.
 */
export function useWordbies(
  pack: LanguagePack,
  difficulty: Difficulty,
  direction: Direction,
  best: number | null,
  missed: readonly string[] | undefined,
) {
  const [state, dispatch] = useReducer(wordbiesReducer, best, initialWordbies);
  // The run as the clock and answers last saw it, between renders.
  const stateRef = useRef(state);
  const drawRef = useRef<RoundDraw | null>(null);
  const { phase, count } = state;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useWordbiesSounds(state);

  // Missed items read after GO are worked in from then on.
  useEffect(() => {
    if (missed?.length) {
      drawRef.current?.workIn(missed);
    }
  }, [missed]);

  // GO: a fresh draw. Only the countdown's timeout calls it.
  const begin = useEffectEvent(() => {
    drawRef.current = wordbiesDraw(pack, { direction, difficulty }, missed);
    dispatch({ type: "start", at: performance.now() });
  });

  useEffect(() => {
    if (phase !== "countdown") {
      return;
    }

    const t = setTimeout(
      () => (count > 0 ? dispatch({ type: "tick" }) : begin()),
      count > 0 ? RULES.countdownBeatMs : RULES.countdownGoMs,
    );

    return () => clearTimeout(t);
  }, [phase, count]);

  // The run clock: arrivals, then the next Wordbie when one is due.
  const beat = useEffectEvent(() => {
    for (const action of beatActions(
      stateRef.current,
      performance.now(),
      pack,
      drawRef.current,
    )) {
      dispatch(action);
    }
  });

  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    const id = setInterval(beat, CLOCK_MS);
    const subscription = AppState.addEventListener("change", (status) =>
      dispatch(runPauseAction(status, performance.now())),
    );

    return () => {
      clearInterval(id);
      subscription.remove();
    };
  }, [phase]);

  /** START on the ready screen, or play again after game over. */
  const start = () => dispatch({ type: "countdown" });

  /** An answer entered; the input keeps what was typed while a wrong answer's stun locks it. */
  const answer = (given: string) =>
    dispatch(answerAction(stateRef.current, pack, given, performance.now()));

  return { state, start, answer };
}

/** Plays a run's sounds (ADR 0016): each change in what it shows plays the sounds `wordbiesSounds` picks for it, once, unless sound is off. */
function useWordbiesSounds(state: WordbiesState) {
  const play = usePlaySound();
  const prev = useRef<WordbiesState | null>(null);
  const playFromEffect = useEffectEvent((next: WordbiesState) => {
    for (const sound of wordbiesSounds(prev.current, next)) {
      play(sound);
    }

    prev.current = next;
  });

  useEffect(() => {
    playFromEffect(state);
  }, [state]);
}
