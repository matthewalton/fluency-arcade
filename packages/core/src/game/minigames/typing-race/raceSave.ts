import { missedIds } from "../../../features/coach/gameOverTip.ts";
import { raceScore, type RaceState } from "./race.ts";
import { raceRounds } from "./raceRounds.ts";

/**
 * What an app does around sending a signed-in account's Typing race run to
 * word history (ADR 0008), as `duelSave` does for a duel. `readFirst` is the
 * items a finished run mistyped: game over's coach reads the account's misses
 * of them before the run is sent, so its totals never include this run.
 * `offerBest` is whether a finished run's WPM is sent as a possible best: a
 * new best, or any WPM while the account's best is unknown (the server keeps
 * the higher). A run left before time's up is only sent.
 */
export function raceSave(state: RaceState): {
  readFirst: string[];
  offerBest: boolean;
} {
  if (state.phase !== "gameOver") {
    return { readFirst: [], offerBest: false };
  }

  return {
    readFirst: missedIds(raceRounds(state)),
    offerBest:
      raceScore(state).wpm > 0 && (state.newBest || state.best == null),
  };
}
