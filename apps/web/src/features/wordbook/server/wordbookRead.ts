import { WORDBOOK } from "@fluency-arcade/core/config/game";
import type {
  Wordbook,
  WordbookEntry,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  ORDERS,
  WORDBOOK_TABS,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { z } from "zod";

import { pageWindow } from "@/lib/paging";

import { loadItemIds } from "./data/wordbookItems";
import { countItems, loadTabEntries } from "./data/wordbookTotals";

import "server-only";

const querySchema = z.strictObject({
  tab: z.enum(WORDBOOK_TABS),
  order: z.enum(ORDERS),
  page: z.int().min(1),
});

/**
 * One page of an account's wordbook for one pack, from item stats: grouped,
 * filtered, sorted and paged in the database. A page past the end gives the
 * last page. With `whole`, the tab's whole list instead of a page. Null for
 * a pack or query the server can't read. The caller has read the session:
 * the web's `loadWordbook` server action and the mobile app's Wordbook route.
 */
export async function readWordbook(
  userId: string,
  packId: unknown,
  query: unknown,
  whole: unknown = false,
): Promise<Wordbook | null> {
  const parsed = querySchema.safeParse(query);

  if (!isPackId(packId) || !parsed.success || typeof whole !== "boolean") {
    return null;
  }

  const ids = await loadItemIds(packId);
  const { tab, order, page: asked } = parsed.data;
  const read = { userId, packId, ids, tab, order };

  if (whole) {
    const [counts, list] = await Promise.all([
      countItems(userId, packId, ids),
      loadTabEntries(read),
    ]);

    return {
      seen: counts.seen,
      missedCount: counts.missed,
      bestCount: counts.best,
      page: 1,
      pageCount: 1,
      entries: [],
      list,
    };
  }

  // The page asked for is read alongside the counts; it is read again only
  // in the rare case the counts show it is now past the end.
  const [counts, askedEntries] = await Promise.all([
    countItems(userId, packId, ids),
    loadTabEntries(read, asked),
  ]);
  const { page, pageCount } = pageWindow(
    asked,
    tab === "missed" ? counts.missed : counts.best,
    WORDBOOK.pageSize,
  );
  const entries =
    page === asked ? askedEntries : await loadTabEntries(read, page);

  return {
    seen: counts.seen,
    missedCount: counts.missed,
    bestCount: counts.best,
    page,
    pageCount,
    entries,
    list: null,
  };
}

/**
 * Every item of one tab for an account in one pack, in the tab's order,
 * unpaged, for the Wordbook's search, filters and Anki export. Null for a
 * pack or query the server can't read. The caller has read the session.
 */
export async function readWordbookList(
  userId: string,
  packId: unknown,
  tab: unknown,
  order: unknown,
): Promise<WordbookEntry[] | null> {
  const parsed = querySchema
    .pick({ tab: true, order: true })
    .safeParse({ tab, order });

  if (!isPackId(packId) || !parsed.success) {
    return null;
  }

  const ids = await loadItemIds(packId);

  return loadTabEntries({ userId, packId, ids, ...parsed.data });
}
