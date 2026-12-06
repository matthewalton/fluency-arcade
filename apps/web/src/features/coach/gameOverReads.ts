import { queryOptions, skipToken } from "@tanstack/react-query";

import { loadGameOverReads } from "@/server/reads";

import type { GameOverGame } from "./gameOverTip";
import type { GameOverReads } from "./server/gameOverReads";

/** The items missed in a game, in order: what game over's read asks about. */
export const missedIds = (rounds: GameOverGame["rounds"]) =>
  rounds.filter((r) => !r.right).map((r) => r.itemId);

/**
 * The account's misses before one game (`game`, its `startedAt`) and the
 * word notes of the items it missed, in one read. It starts while the last
 * answer's band plays (or as game over mounts), before the game is saved,
 * and server actions run one at a time in the order they are called, so the
 * totals never include the game. Never read again (no stale time, no retry)
 * for the same reason. An empty `missed` skips it: a game with no miss.
 */
export const gameOverReadsQuery = (
  packId: string,
  missed: readonly string[],
  game: number,
) =>
  queryOptions({
    queryKey: ["gameOverReads", packId, game, missed],
    queryFn:
      missed.length > 0
        ? async (): Promise<GameOverReads> => {
            try {
              // Null only for input the server refuses: no totals and no notes.
              return (
                (await loadGameOverReads(packId, missed)) ?? {
                  totals: null,
                  notes: {},
                }
              );
            } catch {
              // Offline: every miss counts as new, and the tip goes without its note.
              return { totals: null, notes: {} };
            }
          }
        : skipToken,
    staleTime: Infinity,
    retry: false,
  });
