import {
  type GameOverReads,
  isGameOverReads,
} from "@fluency-arcade/core/features/coach/gameOverReads";
import { duelRecordOf } from "@fluency-arcade/core/features/duel/duelRecord";
import { duelSave } from "@fluency-arcade/core/features/duel/duelSave";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Direction } from "@fluency-arcade/core/game/types";
import {
  type QueryClient,
  queryOptions,
  skipToken,
} from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";

import { api } from "@/features/account/api";
import { dailyQuery } from "@/features/daily/dailyStatus";

/** Which account's game this is: the pack, the minigame, the direction it asked in, and for a daily challenge the UTC day of its set. */
export type DuelMeta = {
  packId: string;
  minigameId: MinigameId;
  direction: Direction | null;
  daily?: { day: string };
};

const bestPath = (packId: string, minigameId: string) =>
  `/api/packs/${encodeURIComponent(packId)}/bests/${encodeURIComponent(minigameId)}`;

/**
 * The signed-in account's best score in one minigame of a pack, 0 with none
 * yet, as it was when the app first asked. Skipped for a guest, who has no best (ADR 0008).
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
    // Read once: the app raises it itself when it saves a new best, so an
    // older read never replaces a best just saved. Signing out clears it.
    staleTime: Infinity,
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
 * Send a signed-in account's finished or abandoned solo duel to its word
 * history, in one write (ADR 0008), and a finished one's score as its best
 * when it may be one (the server keeps the higher). A daily challenge's
 * status is read again once its run is in, so its streak is the new one.
 * Never rejects: answers whether the duel was sent.
 */
export async function saveDuel(
  queryClient: QueryClient,
  meta: DuelMeta,
  state: DuelState,
  endedAt: number,
): Promise<boolean> {
  const { readFirst, offerBest } = duelSave(state);

  try {
    if (readFirst.length > 0) {
      // Game over's coach reads the misses before this game is among them.
      await queryClient.query(
        gameOverReadsQuery(meta.packId, readFirst, state.startedAt),
      );
    }

    await api("/api/duels", {
      method: "POST",
      // The id keeps a duel sent twice to one row.
      body: JSON.stringify(duelRecordOf(randomUUID(), meta, state, endedAt)),
    });

    if (meta.daily) {
      await queryClient.invalidateQueries({
        queryKey: dailyQuery(meta.packId, true).queryKey,
      });
    }

    if (offerBest) {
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

    return true;
  } catch {
    // Offline or signed out elsewhere: this duel isn't kept.
    return false;
  }
}
