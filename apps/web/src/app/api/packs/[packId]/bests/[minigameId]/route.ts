import { isPackId } from "@fluency-arcade/core/packs/index";
import { revalidateTag } from "next/cache";

import { bestGet, bestPut } from "@/features/account/server/bestRoute";
import { writeBest } from "@/features/account/server/bestWrite";
import { currentUserId } from "@/server/auth";
import { BESTS_TAG, loadBests } from "@/server/data/bests";

/** The signed-in account's best score in one minigame of a pack, for the mobile app. */
export const GET = bestGet({ currentUserId, isPackId, loadBests });

/**
 * Save a best score to the signed-in account, for the mobile app: the same
 * write as the web's `saveAccountBest` server action. What the web has
 * cached of the bests expires at once.
 */
export const PUT = bestPut({
  currentUserId,
  writeBest,
  expireBests: () => {
    revalidateTag(BESTS_TAG, { expire: 0 });
  },
});
