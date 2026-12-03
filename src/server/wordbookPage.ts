import { cacheLife, cacheTag } from "next/cache";

import { loadWordbook, type WordbookQuery } from "./wordbook";
import { WORDBOOK_TAG } from "./wordbookTag";

import "server-only";

/**
 * One page of the signed-in account's Wordbook, through its search and filters, for the `/wordbook` page.
 * Private: it reads the session, so it is never kept in a shared server cache,
 * only by this browser's router for a few minutes. Updating `WORDBOOK_TAG` from
 * a server action (a duel recorded) clears the browser's copy.
 */
export async function loadWordbookPage(packId: string, query: WordbookQuery) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  return loadWordbook(packId, query);
}
