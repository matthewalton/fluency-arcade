import { RULES } from "@fluency-arcade/core/config/game";
import {
  initialWordbies,
  spawnDue,
  wordbiesReducer,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  dealWordbie,
  wordbieHit,
} from "@fluency-arcade/core/features/wordbies/wordbiesMatch";
import { wordbiesSounds } from "@fluency-arcade/core/features/wordbies/wordbiesSounds";
import { wordStrikeRules } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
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

/** The run clock's beat: how often Wordbies are checked for arriving and the next one for setting off. */
const CLOCK_MS = 50;

/**
 * A Wordbies run's controller, the web's (`useWordbies`) on this device:
 * wires core's pure reducer to the countdown, the run clock, Word Strike's
 * draw and the app going to the background, which pauses the run. Each run,
 * play again included, deals a fresh draw. `best` is the account's best in
 * this pack, null for a guest and until it loads.
 */
export function useWordbies(
  pack: LanguagePack,
  difficulty: Difficulty,
  direction: Direction,
  best: number | null,
) {
  const [state, dispatch] = useReducer(wordbiesReducer, best, initialWordbies);
  // The run as the clock and answers last saw it, between renders.
  const stateRef = useRef(state);
  const drawRef = useRef<RoundDraw | null>(null);
  const { phase, count } = state;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  useWordbiesSounds(state);

  // GO: a fresh draw. Only the countdown's timeout calls it.
  const begin = useEffectEvent(() => {
    drawRef.current = wordStrikeRules.startDraw(pack, {
      direction,
      difficulty,
    });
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

  // The run clock: arrivals, then the next Wordbie when one is due, dealt
  // so that no two on screen share an answer.
  const beat = useEffectEvent(() => {
    const at = performance.now();
    const draw = drawRef.current;

    dispatch({ type: "clock", at });

    if (draw && spawnDue(stateRef.current, at)) {
      const round = dealWordbie(pack, draw, stateRef.current.walking);

      if (round) {
        dispatch({ type: "spawn", round, at });
      }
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

  /**
   * An answer entered: it knocks out the closest Wordbie it is an accepted
   * answer for, or is wrong. False while a wrong answer's stun locks the
   * input, so the input keeps what was typed.
   */
  const answer = (given: string): boolean => {
    const at = performance.now();
    const now = stateRef.current;

    if (at < now.stunUntil) {
      return false;
    }

    dispatch({
      type: "answer",
      hit: wordbieHit(pack, now.walking, given),
      given,
      at,
    });

    return true;
  };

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
