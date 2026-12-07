import { isPackId } from "@fluency-arcade/core/packs/index";

import { readLeaderboards } from "@/features/leaderboard/server/data/leaderboard";
import { leaderboardsGet } from "@/features/leaderboard/server/leaderboardsGet";
import { getCurrentUser } from "@/server/data/user";

/** Every Gauntlet leaderboard of one pack, for the mobile app: the same read as the web's `loadLeaderboards`, for a guest too. */
export const GET = leaderboardsGet({
  currentAccount: getCurrentUser,
  isPackId,
  readLeaderboards: (account, packId) =>
    readLeaderboards(account, packId, Date.now()),
});
