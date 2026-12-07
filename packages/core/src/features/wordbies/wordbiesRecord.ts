/**
 * A Wordbies run as word history keeps it, and its GOT THROUGH list. Plain
 * functions, the same in every app; relative imports keep it loadable by
 * `node --test`.
 */
import type { Direction, Miss } from "../../game/types.ts";
import { duelRecordOf } from "../duel/duelRecord.ts";
import type { WordbiesState } from "./wordbies.ts";

/**
 * A finished or abandoned run as word history keeps it (ADR 0008): a solo
 * Word Strike duel in the run's direction, so its missed items are Word
 * Strike's. Its score is the run's own best score, so the duel keeps none,
 * as a Gauntlet run's duels don't. Wordbies still walking aren't in it.
 */
export function wordbiesRecord(
  id: string,
  packId: string,
  direction: Direction,
  state: WordbiesState,
  endedAt: number,
) {
  return duelRecordOf(
    id,
    { packId, minigameId: "word-strike", direction },
    {
      score: 0,
      stage: state.wave,
      startedAt: state.startedAt,
      rounds: state.rounds,
    },
    endedAt,
  );
}

/** The words that reached Stik, in the order they did: game over's GOT THROUGH. */
export const gotThrough = (state: WordbiesState): Miss[] =>
  state.rounds.filter((r): r is Miss => r.reason === "timeout");
