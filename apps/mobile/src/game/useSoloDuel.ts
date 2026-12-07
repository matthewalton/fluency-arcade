import {
  dailyDraw,
  dailyWords,
} from "@fluency-arcade/core/features/daily/daily";
import { answered } from "@fluency-arcade/core/game/answer";
import { duelReducer, initialDuel } from "@fluency-arcade/core/game/duel";
import type {
  MinigameOptions,
  RoundDraw,
  RoundRules,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useReducer, useRef } from "react";

import { useSoloDuelSounds } from "@/features/sound/useSoloDuelSounds";

import { useRoundClock } from "./useRoundClock";

/**
 * A solo duel: wires core's pure reducer to this device's round clock
 * (`useRoundClock`), and plays its sound effects. Every rule is core's.
 * `best` is the account's best score in this minigame, null for a guest and
 * until it loads. `daily` makes it the daily challenge: the set of that UTC
 * day, in order, ending after its last item.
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
  // The duel's draw order; each duel, START AGAIN included, starts a fresh one.
  const drawRef = useRef<RoundDraw | null>(null);

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  // GO: a fresh draw order and the first round.
  const begin = () => {
    const draw = daily
      ? dailyDraw(pack, daily.day)
      : rules.startDraw(pack, opts);

    drawRef.current = draw;
    dispatch({ type: "start", round: draw.next(), at: performance.now() });
  };

  const advance = () => {
    const draw = drawRef.current;

    if (!draw) {
      return;
    }

    const last = state.rounds.at(-1);

    // Matching pairs locks a right pair in, and ends a board whose fuse ran out.
    if (last) {
      draw.settle?.(last.round, last.reason);
    }

    dispatch({ type: "next", round: draw.next(), at: performance.now() });
  };

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  useSoloDuelSounds(state, fuseLit);

  /** START on the ready screen, or START AGAIN after game over. */
  const start = () => dispatch({ type: "countdown" });

  /** `itemId` is the item the answer is for, when the player chose it (Matching pairs). */
  const submit = (answer: string, itemId?: string) =>
    dispatch(answered(pack, rules, state.round, answer, itemId));

  /** Listening: the round's word has been said once. */
  const spoken = () => dispatch({ type: "spoken" });

  return { state, fuseLit, start, submit, spoken };
}
