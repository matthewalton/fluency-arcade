import type { Shown } from "@fluency-arcade/core/features/wordbook/wordbook";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { cacheLife, cacheTag } from "next/cache";

import { currentUserId } from "../../../server/auth";
import { readWordbookBoards } from "./wordbookBoards";
import { readWordbookGroups } from "./wordbookGroups";

import "server-only";

/** The tag on every Wordbook page; a duel recorded updates it. */
export const WORDBOOK_TAG = "wordbook";

/**
 * The signed-in account's Wordbook in one pack, each group cut to its
 * `shown` count (or with "all", whole), for the `/wordbook` page. Null for a
 * guest or a pack the server doesn't know.
 * Private: it reads the session, so it is never kept in a shared server cache,
 * only by this browser's router for a few minutes. Updating `WORDBOOK_TAG` from
 * a server action (a duel recorded) clears the browser's copy.
 */
export async function loadWordbookGroups(packId: string, shown: Shown | "all") {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await currentUserId();

  return userId && isPackId(packId)
    ? readWordbookGroups(userId, packId, shown)
    : null;
}

/**
 * The signed-in account's FOCUS TODAY and PROGRESS in one pack, for the
 * `/wordbook` page, kept like `loadWordbookGroups`. Null for a guest or a
 * pack the server doesn't know.
 */
export async function loadWordbookBoards(packId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await currentUserId();

  return userId && isPackId(packId) ? readWordbookBoards(userId, packId) : null;
}
