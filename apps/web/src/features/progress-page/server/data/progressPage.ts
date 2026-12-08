import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { cacheLife, cacheTag } from "next/cache";

import { WORDBOOK_TAG } from "@/features/wordbook/server/wordbookPage";
import { currentUserId } from "@/server/auth";

import { readProgress } from "../progressRead";

import "server-only";

/**
 * The signed-in account's Progress page in one pack and window, kept like
 * the Wordbook's reads (`loadWordbookGroups`): private to this browser for a
 * few minutes, cleared by a duel recorded (`WORDBOOK_TAG`). Null for a
 * guest or a pack the server doesn't know.
 */
export async function loadProgress(packId: string, window: ProgressWindow) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await currentUserId();

  return userId && isPackId(packId)
    ? readProgress(userId, packId, window)
    : null;
}
