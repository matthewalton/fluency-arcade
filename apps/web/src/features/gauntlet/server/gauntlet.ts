"use server";

import { updateTag } from "next/cache";

import { currentUserId } from "../../../server/auth";
import { getDb } from "../../../server/db";
import { gauntletRun } from "../../../server/schema";
import { GAUNTLET_TAG } from "./data/gauntlet";
import { parseGauntletRun } from "./gauntletRuns";

/**
 * Save a finished Gauntlet run to the signed-in account. Does nothing for a
 * guest or a run that fails the check; a run sent twice is kept once.
 */
export async function saveGauntletRun(input: unknown): Promise<void> {
  const userId = await currentUserId();
  const run = parseGauntletRun(input);

  if (!userId || !run) {
    return;
  }

  await getDb()
    .insert(gauntletRun)
    .values({ userId, ...run })
    .onConflictDoNothing({ target: gauntletRun.id });
  updateTag(GAUNTLET_TAG);
}
