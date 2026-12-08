import {
  dailyDraw,
  dailyWords,
} from "@fluency-arcade/core/features/daily/daily";
import { keepOnly } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { answered } from "@fluency-arcade/core/game/answer";
import { duelReducer, initialDuel } from "@fluency-arcade/core/game/duel";
import type {
  MinigameOptions,
  RoundDraw,
  RoundRules,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent, useReducer, useRef } from "react";

import { useSoloDuelSounds } from "@/features/sound/useSoloDuelSounds";

import { useRoundClock } from "./useRoundClock";

/**
 * A solo duel: wires core's pure reducer to this device's round clock
 * (`useRoundClock`), and plays its sound effects. Every rule is core's.
 * `best` is the account's best score in this minigame, null for a guest and
 * until it loads. `daily` makes it the daily challenge: the set of that UTC
 * day, in order, ending after its last item. `practice` makes it a practice
 * duel of exactly those items (FOCUS TODAY's), any tier, keeping no best
 * score: all of them the first time, then on START AGAIN those not answered
 * right since, until every one has been, then all again (as the web's).
 * `account` is what a signed-in account's duel of the whole pool reads, each
 * undefined for a guest and until (or unless) it is read: `due`, the due
 * items the draw works in early (ADR 0027), and `missed`, the items last
 * missed, which a right answer turns into a comeback.
 */
export function useSoloDuel(
  pack: LanguagePack,
  rules: RoundRules,
  opts: MinigameOptions,
  best: number | null,
  daily: { day: string } | null = null,
  practice: readonly string[] | null = null,
  account: { due?: readonly string[]; missed?: readonly string[] } = {},
) {
  const { due, missed } = account;
  // Opens on the ready screen; START runs the countdown, then the first round.
  // A practice duel counts its items as missed until each is answered right.
  const [state, dispatch] = useReducer(duelReducer, undefined, () => ({
    ...initialDuel(rules.sampleRound(pack, opts), {
      minigame: rules.id,
      dailyTotal: daily && dailyWords(pack, daily.day).length,
      practice: practice != null,
    }),
    lastMissed: practice && [...practice],
  }));
  // The duel's draw order; each duel, START AGAIN included, starts a fresh one.
  const drawRef = useRef<RoundDraw | null>(null);

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  // Due items read after the first round are worked in from then on.
  useEffect(() => {
    if (due?.length) {
      drawRef.current?.workIn(due);
    }
  }, [due]);

  /**
   * The items last missed, once read (again after a saved duel): the reducer
   * scores comebacks against them. A re-read that lands mid-duel is older
   * than the reducer's own list, which already counts this duel's comebacks,
   * so it waits for game over, when the duel's save reads them again.
   */
  const loadMissed = useEffectEvent((itemIds: readonly string[]) => {
    const between = state.phase === "idle" || state.phase === "gameOver";

    if (between || state.lastMissed === null) {
      dispatch({ type: "loadLastMissed", itemIds: [...itemIds] });
    }
  });

  useEffect(() => {
    if (missed) {
      loadMissed(missed);
    }
  }, [missed]);

  /** A practice duel's draw: its items still missed, or all of them again. */
  const practiceDraw = (items: readonly string[]) => {
    const left = keepOnly(items, state.lastMissed ?? []);

    return rules.startPracticeDraw?.(pack, opts, left.length ? left : items);
  };

  /** A duel of the whole pool's draw, with the due items worked in early. */
  const poolDraw = () => {
    const draw = rules.startDraw(pack, opts);

    if (due?.length) {
      draw.workIn(due);
    }

    return draw;
  };

  // GO: a fresh draw order and the first round.
  const begin = () => {
    const draw = daily
      ? dailyDraw(pack, daily.day)
      : ((practice && practiceDraw(practice)) ?? poolDraw());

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
