import {
  type GameOverReads,
  isGameOverReads,
} from "@fluency-arcade/core/features/coach/gameOverReads";
import { missedIds } from "@fluency-arcade/core/features/coach/gameOverTip";
import { duelRecordOf } from "@fluency-arcade/core/features/duel/duelRecord";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Direction } from "@fluency-arcade/core/game/types";
import {
  type QueryClient,
  queryOptions,
  skipToken,
} from "@tanstack/react-query";

import { api } from "@/lib/api";

/** Which account's game this is: the pack, the minigame and the direction it asked in. */
export type DuelMeta = {
  packId: string;
  minigameId: MinigameId;
  direction: Direction | null;
};

const bestPath = (packId: string, minigameId: string) =>
  `/api/packs/${encodeURIComponent(packId)}/bests/${encodeURIComponent(minigameId)}`;

/**
 * The signed-in account's best score in one minigame of a pack, 0 with none
 * yet. Skipped for a guest, who has no best (ADR 0008).
 */
export const bestQuery = (
  packId: string,
  minigameId: string,
  signedIn: boolean,
) =>
  queryOptions({
    queryKey: ["best", packId, minigameId],
    queryFn: signedIn
      ? async (): Promise<number> => {
          const response = await api(bestPath(packId, minigameId));
          const body: unknown = await response.json();

          if (
            body === null ||
            typeof body !== "object" ||
            !("best" in body) ||
            typeof body.best !== "number"
          ) {
            throw new Error("Not a best score");
          }

          return body.best;
        }
      : skipToken,
  });

/** Each round of a duel as game over's coach reads it: its item and whether it was right. */
export const coachRounds = (state: DuelState) =>
  state.rounds.map((r) => ({
    itemId: r.round.itemId,
    right: r.reason === "correct",
  }));

const NO_READS: GameOverReads = { totals: null, notes: {} };

/**
 * The account's misses before one game (`game`, its `startedAt`) and the
 * word notes of the items it missed, in one read. `saveDuel` waits for it
 * before it sends the game, so the totals never include the game; never read
 * again (no stale time, no retry) for the same reason. An empty `missed`
 * skips it: a game with no miss, or a guest's.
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
              const query = missed
                .map((id) => `item=${encodeURIComponent(id)}`)
                .join("&");
              const response = await api(
                `/api/packs/${encodeURIComponent(packId)}/game-over?${query}`,
              );
              const body: unknown = await response.json();

              return isGameOverReads(body) ? body : NO_READS;
            } catch {
              // Offline: every miss counts as new, and the tip goes without its note.
              return NO_READS;
            }
          }
        : skipToken,
    staleTime: Infinity,
    retry: false,
  });

/**
 * A v4 uuid for a duel, so one sent twice is kept once. Made from
 * `Math.random`, as the app's JavaScript engine (Hermes) has no
 * `crypto.randomUUID`: the id only has to be unlike any other duel's, it
 * guards nothing.
 */
function newDuelId(): string {
  const hex = (n: number) =>
    Array.from({ length: n }, () =>
      Math.floor(Math.random() * 16).toString(16),
    ).join("");
  const variant = (8 + Math.floor(Math.random() * 4)).toString(16);

  return `${hex(8)}-${hex(4)}-4${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
}

/**
 * Send a signed-in account's finished or abandoned solo duel to its word
 * history, in one write (ADR 0008), and a finished one's score as its best
 * when it may be one (the server keeps the higher). Never rejects.
 */
export async function saveDuel(
  queryClient: QueryClient,
  meta: DuelMeta,
  state: DuelState,
  endedAt: number,
): Promise<void> {
  const finished = state.phase === "gameOver";
  const missed = missedIds(coachRounds(state));

  try {
    if (finished && missed.length > 0) {
      // Game over's coach reads the misses before this game is among them.
      await queryClient.query(
        gameOverReadsQuery(meta.packId, missed, state.startedAt),
      );
    }

    await api("/api/duels", {
      method: "POST",
      body: JSON.stringify(duelRecordOf(newDuelId(), meta, state, endedAt)),
    });

    // A best that hasn't loaded is unknown: the score is offered anyway.
    if (finished && state.score > 0 && (state.newBest || state.best == null)) {
      const { packId, minigameId } = meta;

      await api(bestPath(packId, minigameId), {
        method: "PUT",
        body: JSON.stringify({ score: state.score }),
      });
      queryClient.setQueryData(
        bestQuery(packId, minigameId, true).queryKey,
        (best) => Math.max(best ?? 0, state.score),
      );
    }
  } catch {
    // Offline or signed out elsewhere: this duel isn't kept.
  }
}
