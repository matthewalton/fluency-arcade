import { FUSE_SEGMENTS, RULES } from "@fluency-arcade/core/config/game";
import { answered } from "@fluency-arcade/core/game/answer";
import { duelReducer, initialDuel } from "@fluency-arcade/core/game/duel";
import { fuseLitAt, holdMs } from "@fluency-arcade/core/game/roundClock";
import type {
  MinigameOptions,
  RoundDraw,
  RoundRules,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

/**
 * A solo duel: wires core's pure reducer to this device's timers (the
 * countdown, the fuse while a round is live, and holding each outcome on
 * screen). Every rule is core's. `best` is the account's best score in this
 * minigame, null for a guest and until it loads.
 */
export function useSoloDuel(
  pack: LanguagePack,
  rules: RoundRules,
  opts: MinigameOptions,
  best: number | null,
) {
  // Opens on the ready screen; START runs the countdown, then the first round.
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(rules.sampleRound(pack, opts), { minigame: rules.id }),
  );
  const [fuseLit, setFuseLit] = useState(FUSE_SEGMENTS);
  // The duel's draw order; each duel, START AGAIN included, starts a fresh one.
  const drawRef = useRef<RoundDraw | null>(null);
  const { phase, round, fuseMs, outcome, fxKey, count } = state;

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  // The fuse burns while a prompt is live; running out is a timeout.
  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    const deadline = performance.now() + fuseMs;
    const id = setInterval(() => {
      const lit = fuseLitAt(deadline - performance.now(), fuseMs);

      setFuseLit(lit);

      if (lit === 0) {
        clearInterval(id);
        dispatch({
          type: "resolve",
          loser: "you",
          reason: "timeout",
          at: performance.now(),
        });
      }
    }, 50);

    return () => clearInterval(id);
  }, [phase, round, fuseMs]);

  // GO: a fresh draw order and the first round.
  const begin = useEffectEvent(() => {
    const draw = rules.startDraw(pack, opts);

    drawRef.current = draw;
    setFuseLit(FUSE_SEGMENTS);
    dispatch({ type: "start", round: draw.next(), at: performance.now() });
  });

  const advance = useEffectEvent(() => {
    const draw = drawRef.current;

    if (!draw) {
      return;
    }

    setFuseLit(FUSE_SEGMENTS);
    dispatch({ type: "next", round: draw.next(), at: performance.now() });
  });

  // After an outcome: hold it on screen, then the next prompt or game over.
  useEffect(() => {
    if (phase !== "resolving" || !outcome) {
      return;
    }

    const t = setTimeout(
      () => {
        if (outcome.gameOver) {
          dispatch({ type: "gameOver" });
        } else {
          advance();
        }
      },
      holdMs(outcome, false),
    );

    return () => clearTimeout(t);
  }, [phase, outcome, fxKey]);

  // Countdown: one beat per number, a shorter one on GO, then the first round.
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

  /** START on the ready screen, or START AGAIN after game over. */
  const start = () => dispatch({ type: "countdown" });

  const submit = (answer: string) =>
    dispatch(answered(pack, rules, state.round, answer));

  return { state, fuseLit, start, submit };
}
