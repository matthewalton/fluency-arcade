import type { WordbookQuery } from "@fluency-arcade/core/features/wordbook/wordbook";
import { cacheLife, cacheTag } from "next/cache";

import { loadWordbook } from "./wordbook";

import "server-only";

/** The tag on every Wordbook page; a duel recorded updates it. */
export const WORDBOOK_TAG = "wordbook";

/**
 * One page of the signed-in account's Wordbook (or with `whole`, a tab's
 * whole list), for the `/wordbook` page.
 * Private: it reads the session, so it is never kept in a shared server cache,
 * only by this browser's router for a few minutes. Updating `WORDBOOK_TAG` from
 * a server action (a duel recorded) clears the browser's copy.
 */
export async function loadWordbookPage(
  packId: string,
  query: WordbookQuery,
  whole: boolean,
) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  return loadWordbook(packId, query, whole);
}
