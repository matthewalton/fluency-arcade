import { RACE, RULES } from "@fluency-arcade/core/config/game";
import {
  initialRace,
  raceReducer,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { runsLow } from "@fluency-arcade/core/game/minigames/typing-race/raceInput";
import { raceRounds } from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import {
  dealAhead,
  type RaceDraw,
  racePool,
  type RaceText,
  startRaceDraw,
} from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import { useSignedIn } from "@/features/account/authClient";
import { bestQuery, saveRace } from "@/features/duel/accountSaves";
import { useSaveGame } from "@/features/duel/useSaveGame";

/**
 * A Typing race run: wires core's pure reducer to this device's timers (the
 * countdown and the run's one clock), to the text's draw order, and for a
 * signed-in account to its best WPM and word history (ADR 0008); a guest's
 * run keeps nothing. Each run, START AGAIN included, deals a fresh draw.
 */
export function useRace(
  pack: LanguagePack,
  difficulty: Difficulty,
  text: RaceText,
) {
  const [state, dispatch] = useReducer(raceReducer, undefined, initialRace);
  // Whole seconds left on the clock: the HUD changes once a second, not every tick.
  const [secondsLeft, setSecondsLeft] = useState(RACE.runMs / 1000);
  const drawRef = useRef<RaceDraw | null>(null);
  const { phase, count, startedAt } = state;
  const packId = pack.meta.id;
  const signedIn = useSignedIn();
  // Null for a guest and until it loads.
  const { data: best = null } = useQuery(
    bestQuery(packId, "typing-race", signedIn),
  );

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  useSaveGame(
    signedIn,
    {
      startedAt,
      played: raceRounds(state).length > 0,
      over: phase === "gameOver",
    },
    (queryClient, endedAt) => saveRace(queryClient, packId, state, endedAt),
  );

  // GO: a fresh draw and clock, and the first stretch of text.
  const begin = useEffectEvent(() => {
    const draw = startRaceDraw(racePool(pack, text, difficulty));

    drawRef.current = draw;
    setSecondsLeft(RACE.runMs / 1000);
    dispatch({
      type: "start",
      pieces: dealAhead(draw, RACE.wordsAhead),
      at: performance.now(),
    });
  });

  // Countdown: one beat per number, a shorter one on GO, then the text.
  useEffect(() => {
    if (phase !== "countdown") {
      return;
    }

    const t = setTimeout(
      () => {
        if (count > 0) {
          dispatch({ type: "tick" });
        } else {
          begin();
        }
      },
      count > 0 ? RULES.countdownBeatMs : RULES.countdownGoMs,
    );

    return () => clearTimeout(t);
  }, [phase, count]);

  // The clock runs from the first moment the player can type, not their first key.
  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    const end = startedAt + RACE.runMs;
    const id = setInterval(() => {
      const left = end - performance.now();

      setSecondsLeft(Math.max(0, Math.ceil(left / 1000)));

      if (left <= 0) {
        clearInterval(id);
        dispatch({ type: "timeUp" });
      }
    }, 100);

    return () => clearInterval(id);
  }, [phase, startedAt]);

  /** START on the ready screen, or START AGAIN after game over. */
  const start = () => {
    // The last run's clock stopped at 0:00: the countdown shows a full one.
    setSecondsLeft(RACE.runMs / 1000);
    dispatch({ type: "countdown" });
  };

  /** What the input holds now. More text is dealt whenever the run is low on it. */
  const type = (value: string) => {
    const draw = drawRef.current;

    // React Native doesn't say which syllable a keyboard is still composing.
    if (draw && runsLow(state, value, "")) {
      dispatch({ type: "deal", pieces: dealAhead(draw, RACE.wordsAhead) });
    }

    dispatch({ type: "input", value, composing: "", at: performance.now() });
  };

  /** Enter finishes the word typed so far, as Space does. */
  const enter = () => dispatch({ type: "enter", at: performance.now() });

  return { state, signedIn, secondsLeft, start, type, enter };
}
