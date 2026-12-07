import { getDb } from "../../../server/db";
import { gauntletRun } from "../../../server/schema";
import { parseGauntletRun } from "./gauntletRuns";

import "server-only";

/**
 * Save a finished Gauntlet run to an account: the one write behind the web's
 * server action and the mobile app's route. A run sent twice is kept once.
 * False for a run that fails the check, which isn't saved.
 */
export async function writeGauntletRun(
  userId: string,
  input: unknown,
): Promise<boolean> {
  const run = parseGauntletRun(input);

  if (!run) {
    return false;
  }

  await getDb()
    .insert(gauntletRun)
    .values({ userId, ...run })
    .onConflictDoNothing({ target: gauntletRun.id });

  return true;
}
