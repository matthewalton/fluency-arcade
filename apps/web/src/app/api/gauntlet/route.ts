import { revalidateTag } from "next/cache";

import { GAUNTLET_TAG } from "@/features/gauntlet/server/data/gauntlet";
import { gauntletRunPost } from "@/features/gauntlet/server/gauntletRoutes";
import { writeGauntletRun } from "@/features/gauntlet/server/gauntletWrite";
import { currentUserId } from "@/server/auth";

/**
 * Save a finished Gauntlet run to the signed-in account, for the mobile app:
 * the same write as the web's `saveGauntletRun` server action. `updateTag`
 * is for server actions only, so the web's cached runs are expired at once
 * the way the docs give for a route handler: the run shows in the web's
 * bests and leaderboards on their next read.
 */
export const POST = gauntletRunPost({
  currentUserId,
  writeGauntletRun,
  expireRuns: () => revalidateTag(GAUNTLET_TAG, { expire: 0 }),
});
