/**
 * A Typing race run as word history keeps it, the same from the web app and
 * the mobile app. A plain function, loadable by `node --test`.
 */
import { HISTORY_LIMITS, RACE } from "../../../config/game.ts";
import { raceScore, type RaceState } from "./race.ts";
import { raceRounds } from "./raceRounds.ts";

/**
 * A finished or abandoned run as word history keeps it (ADR 0008): one duel
 * scored by its WPM, at stage 1, timed by the clock, not by when it is sent.
 * The server checks all of it.
 */
export function raceRecord(
  id: string,
  packId: string,
  state: RaceState,
  endedAt: number,
) {
  const durationMs = Math.round(
    Math.min(RACE.runMs, Math.max(0, endedAt - state.startedAt)),
  );

  return {
    id,
    packId,
    minigameId: "typing-race" as const,
    direction: null,
    mode: "solo" as const,
    score: raceScore(state).wpm,
    stageReached: 1,
    durationMs,
    rounds: raceRounds(state)
      .slice(0, HISTORY_LIMITS.maxRounds)
      .map((r) => ({
        itemId: r.itemId,
        promptId: r.promptId,
        promptKind: "typing" as const,
        outcome: r.right ? ("correct" as const) : ("wrong" as const),
        given: r.given.slice(0, HISTORY_LIMITS.maxGivenLength),
        answerMs: Math.round(r.answerMs),
        stage: 1,
        atMs: Math.min(durationMs, Math.round(r.atMs)),
      })),
  };
}
