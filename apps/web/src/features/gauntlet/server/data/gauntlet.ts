import {
  type BestRuns,
  bestRuns,
} from "@fluency-arcade/core/features/gauntlet/bestRuns";
import { and, eq, max } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { shownPackId } from "@/features/language/packCookie";

import { getCurrentUser } from "../../../../server/data/user";
import { getDb } from "../../../../server/db";
import { gauntletRun } from "../../../../server/schema";
import { readChosenPack } from "../../../language/server/chosenPack";

import "server-only";

/** The tag on an account's cached best Gauntlet runs; a run saved updates it. */
export const GAUNTLET_TAG = "gauntlet";

/**
 * An account's best Gauntlet run in one pack, per mode: its highest saved
 * run. Private: kept only by this browser's router, until a run saved
 * updates `GAUNTLET_TAG`.
 */
export async function loadBestRuns(
  userId: string,
  packId: string,
): Promise<BestRuns> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(GAUNTLET_TAG);

  const rows = await getDb()
    .select({ mode: gauntletRun.mode, best: max(gauntletRun.rounds) })
    .from(gauntletRun)
    .where(and(eq(gauntletRun.userId, userId), eq(gauntletRun.packId, packId)))
    .groupBy(gauntletRun.mode);

  return bestRuns(
    rows.flatMap((r) =>
      r.best == null ? [] : [{ mode: r.mode, best: r.best }],
    ),
  );
}

/** The signed-in player's best runs in the chosen pack, per mode; null for a guest (ADR 0008). */
export async function loadGauntletBests(): Promise<BestRuns | null> {
  const [chosen, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);

  return user ? loadBestRuns(user.id, shownPackId(chosen)) : null;
}
