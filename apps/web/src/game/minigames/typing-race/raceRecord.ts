/**
 * A Typing race run as word history keeps it. A plain function, loadable by
 * `node --test`; the run's rules are in `@fluency-arcade/core`.
 */
import { HISTORY_LIMITS, RACE } from "@fluency-arcade/core/config/game";
import {
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { raceRounds } from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";

import type { DuelRecord } from "../../../server/duelWrite.ts";

/**
 * A finished or abandoned run as word history keeps it (ADR 0008): one duel
 * scored by its WPM, at stage 1, timed by the clock, not by when it is sent.
 */
export function raceRecord(
  id: string,
  packId: string,
  state: RaceState,
  endedAt: number,
): DuelRecord {
  const durationMs = Math.round(
    Math.min(RACE.runMs, Math.max(0, endedAt - state.startedAt)),
  );

  return {
    id,
    packId,
    minigameId: "typing-race",
    direction: null,
    mode: "solo",
    score: raceScore(state).wpm,
    stageReached: 1,
    durationMs,
    rounds: raceRounds(state)
      .slice(0, HISTORY_LIMITS.maxRounds)
      .map((r) => ({
        itemId: r.itemId,
        promptId: r.promptId,
        promptKind: "typing",
        outcome: r.right ? "correct" : "wrong",
        given: r.given.slice(0, HISTORY_LIMITS.maxGivenLength),
        answerMs: Math.round(r.answerMs),
        stage: 1,
        atMs: Math.min(durationMs, Math.round(r.atMs)),
      })),
  };
}
