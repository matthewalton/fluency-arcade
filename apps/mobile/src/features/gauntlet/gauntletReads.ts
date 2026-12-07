import {
  type BestRuns,
  isBestRuns,
} from "@fluency-arcade/core/features/gauntlet/bestRuns";
import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import {
  isLeaderboards,
  type Leaderboards,
} from "@fluency-arcade/core/features/leaderboard/leaderboard";
import {
  type QueryClient,
  queryOptions,
  skipToken,
} from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";

import { api } from "@/features/account/api";

const packPath = (packId: string) => `/api/packs/${encodeURIComponent(packId)}`;

/**
 * The signed-in account's best Gauntlet run per mode in a pack, 0 where it
 * has none. Read again when the app comes back to the front, so a run saved
 * on the web shows here; a run saved here raises it at once. Skipped for a
 * guest, who has no best run (ADR 0008).
 */
export const gauntletBestsQuery = (packId: string, signedIn: boolean) =>
  queryOptions({
    queryKey: ["gauntletBests", packId],
    queryFn: signedIn
      ? async (): Promise<BestRuns> => {
          const response = await api(`${packPath(packId)}/gauntlet`);
          const body: unknown = await response.json();

          if (!isBestRuns(body)) {
            throw new Error("Not best runs");
          }

          return body;
        }
      : skipToken,
  });

/**
 * Every Gauntlet leaderboard of a pack, with the viewer's own row: the
 * sign-in row for a guest, so it is kept apart for a guest and an account.
 * Read again when the app comes back to the front and after a run saved here.
 */
export const leaderboardsQuery = (packId: string, signedIn: boolean) =>
  queryOptions({
    queryKey: ["leaderboards", packId, signedIn],
    queryFn: async (): Promise<Leaderboards> => {
      const response = await api(`${packPath(packId)}/leaderboards`);
      const body: unknown = await response.json();

      if (!isLeaderboards(body)) {
        throw new Error("Not leaderboards");
      }

      return body;
    },
  });

/**
 * Save a signed-in account's finished Gauntlet run (ADR 0008), the same
 * write as the web's: its best in the mode shows at once, and the pack's
 * leaderboards are read again. Never rejects.
 */
export async function saveRun(
  queryClient: QueryClient,
  run: { packId: string; mode: GauntletMode; rounds: number },
): Promise<void> {
  try {
    // The id keeps a run sent twice to one row.
    await api("/api/gauntlet", {
      method: "POST",
      body: JSON.stringify({ id: randomUUID(), ...run }),
    });
    queryClient.setQueryData(
      gauntletBestsQuery(run.packId, true).queryKey,
      (bests) =>
        bests && {
          ...bests,
          [run.mode]: Math.max(bests[run.mode], run.rounds),
        },
    );
    await queryClient.invalidateQueries({
      queryKey: ["leaderboards", run.packId],
    });
  } catch {
    // Offline or signed out elsewhere: this run isn't kept, and isn't sent again later (as on the web); game over still shows it.
  }
}
