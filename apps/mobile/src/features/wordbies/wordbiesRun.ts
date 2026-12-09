/**
 * A Wordbies run's steps in the app, as plain functions over core's
 * reducer: what the run clock's beat and an entered answer dispatch. No
 * React; loadable by `node --test`.
 */
import {
  spawnDue,
  type WordbiesAction,
  wordbiesReducer,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  dealWordbie,
  wordbieHit,
} from "@fluency-arcade/core/features/wordbies/wordbiesMatch";
import type { RoundDraw } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

/**
 * The run clock's beat at `at`: arrivals, then the next Wordbie when one is
 * due, dealt from `draw` so that no two on screen share an answer. No draw
 * (before GO) sends none.
 */
export function beatActions(
  state: WordbiesState,
  at: number,
  pack: LanguagePack,
  draw: RoundDraw | null,
): WordbiesAction[] {
  const clock = { type: "clock", at } as const;
  const clocked = wordbiesReducer(state, clock);

  if (!draw || !spawnDue(clocked, at)) {
    return [clock];
  }

  const round = dealWordbie(pack, draw, clocked.walking);

  return round ? [clock, { type: "spawn", round, at }] : [clock];
}

/**
 * An answer entered at `at`: it knocks out the closest Wordbie it is an
 * accepted answer for, or is wrong. The reducer ignores it while a wrong
 * answer's stun locks the input.
 */
export const answerAction = (
  state: WordbiesState,
  pack: LanguagePack,
  given: string,
  at: number,
): WordbiesAction => ({
  type: "answer",
  hit: wordbieHit(pack, state.walking, given),
  given,
  at,
});
