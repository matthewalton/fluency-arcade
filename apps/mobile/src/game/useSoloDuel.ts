import {
  boardFuseMs,
  FUSE_SEGMENTS,
  RULES,
} from "@fluency-arcade/core/config/game";
import {
  dailyDraw,
  dailyWords,
} from "@fluency-arcade/core/features/daily/daily";
import { answered } from "@fluency-arcade/core/game/answer";
import {
  type BoardClock,
  clockFor,
} from "@fluency-arcade/core/game/boardClock";
import { duelReducer, initialDuel } from "@fluency-arcade/core/game/duel";
import { fuseLitAt, holdMs } from "@fluency-arcade/core/game/roundClock";
import type {
  MinigameOptions,
  RoundDraw,
  RoundRules,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import { useSoloDuelSounds } from "@/features/sound/useSoloDuelSounds";

/**
 * A solo duel: wires core's pure reducer to this device's timers (the
 * countdown, the fuse while a round is live, Matching pairs' animations, and
 * holding each outcome on screen), and plays its sound effects. Every rule
 * is core's. `best` is the
 * account's best score in this minigame, null for a guest and until it loads.
 * `daily` makes it the daily challenge: the set of that UTC day, in order,
 * ending after its last item.
 */
export function useSoloDuel(
  pack: LanguagePack,
  rules: RoundRules,
  opts: MinigameOptions,
  best: number | null,
  daily: { day: string } | null = null,
) {
  // Opens on the ready screen; START runs the countdown, then the first round.
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    initialDuel(rules.sampleRound(pack, opts), {
      minigame: rules.id,
      dailyTotal: daily && dailyWords(pack, daily.day).length,
    }),
  );
  const [fuseLit, setFuseLit] = useState(FUSE_SEGMENTS);
  // The duel's draw order; each duel, START AGAIN included, starts a fresh one.
  const drawRef = useRef<RoundDraw | null>(null);
  // A Matching pairs board has one fuse, started when the board is dealt: each
  // pair made moves on to a new round, so the deadline outlives the round.
  const boardClockRef = useRef<BoardClock | null>(null);
  const {
    phase,
    round,
    fuseMs,
    outcome,
    fxKey,
    count,
    animating,
    promptSpoken,
  } = state;
  const { board } = round;

  useSoloDuelSounds(state, fuseLit);

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  // The fuse burns while a prompt is live (Listening's once its word has been
  // said); running out is a timeout.
  useEffect(() => {
    if (phase !== "playing" || !promptSpoken) {
      return;
    }

    const now = performance.now();
    const total = board ? boardFuseMs(fuseMs, board.pairs.length) : fuseMs;
    let deadline = now + total;

    if (board) {
      boardClockRef.current = clockFor(
        boardClockRef.current,
        board.id,
        now,
        total,
      );
      deadline = boardClockRef.current.deadline;
    }

    const id = setInterval(() => {
      const lit = fuseLitAt(deadline - performance.now(), total);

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
  }, [phase, round, board, fuseMs, promptSpoken]);

  // Matching pairs: each pair's animation ends on its own time, however many are running.
  useEffect(() => {
    const timers = animating.map((pair) =>
      setTimeout(
        () => dispatch({ type: "pairDone", key: pair.key }),
        Math.max(0, pair.doneAt - performance.now()),
      ),
    );

    return () => timers.forEach((t) => clearTimeout(t));
  }, [animating]);

  // GO: a fresh draw order and the first round.
  const begin = useEffectEvent(() => {
    const draw = daily
      ? dailyDraw(pack, daily.day)
      : rules.startDraw(pack, opts);

    drawRef.current = draw;
    boardClockRef.current = null;
    setFuseLit(FUSE_SEGMENTS);
    dispatch({ type: "start", round: draw.next(), at: performance.now() });
  });

  const advance = useEffectEvent(() => {
    const draw = drawRef.current;

    if (!draw) {
      return;
    }

    const last = state.rounds.at(-1);

    // Matching pairs locks a right pair in, and ends a board whose fuse ran out.
    if (last) {
      draw.settle?.(last.round, last.reason);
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
      holdMs(outcome, board != null),
    );

    return () => clearTimeout(t);
  }, [phase, outcome, fxKey, board]);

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

  /** `itemId` is the item the answer is for, when the player chose it (Matching pairs). */
  const submit = (answer: string, itemId?: string) =>
    dispatch(answered(pack, rules, state.round, answer, itemId));

  /** Listening: the round's word has been said once. */
  const spoken = () => dispatch({ type: "spoken" });

  return { state, fuseLit, start, submit, spoken };
}
