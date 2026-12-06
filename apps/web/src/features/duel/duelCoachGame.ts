import type { CoachGame } from "@/features/coach/GameOverCoach";
import { type DuelState, isDailyDone } from "@/game/duel";

/** A solo duel as Stik's game over tip reads it. */
export const duelCoachGame = (state: DuelState): CoachGame => ({
  startedAt: state.startedAt,
  rounds: state.rounds.map((r) => ({
    itemId: r.round.itemId,
    right: r.reason === "correct",
  })),
  newBest: state.newBest,
  dailyDone: isDailyDone(state) ? (state.dailyTotal ?? 0) : null,
});
