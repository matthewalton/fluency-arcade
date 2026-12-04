import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";

import type { CoachGame } from "@/features/coach/GameOverCoach";
import { gameOverReadsQuery, missedIds } from "@/features/coach/gameOverReads";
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

/**
 * Reads what game over's tip needs while the duel's last answer's band
 * plays, so Stik's strip has the tip's size when the board appears.
 */
export function usePrefetchGameOverTip(state: DuelState, packId: string) {
  const queryClient = useQueryClient();
  const lastBand = state.phase === "resolving" && state.outcome?.gameOver;
  const prefetch = useEffectEvent(async () => {
    const missed = missedIds(duelCoachGame(state).rounds);

    if (missed.length === 0) {
      return;
    }

    try {
      await queryClient.query(
        gameOverReadsQuery(packId, missed, state.startedAt),
      );
    } catch {
      // Never thrown (the read falls back itself); game over reads it again if so.
    }
  });

  useEffect(() => {
    if (lastBand) {
      void prefetch();
    }
  }, [lastBand]);
}
