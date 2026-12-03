"use server";

import { z } from "zod";

import { WORDBOOK } from "@/config/game";
import { pageWindow } from "@/lib/paging";
import {
  ORDERS,
  WORDBOOK_TABS,
  type WordbookOrder,
  type WordbookTab,
} from "@/lib/wordbookFilter";
import { listPacks } from "@/packs";

import { currentUserId } from "./auth";
import { loadItemDetail, type WordbookDetail } from "./data/wordbookDetail";
import { loadItemIds } from "./data/wordbookItems";
import {
  countItems,
  loadTabEntries,
  type WordbookEntry,
} from "./data/wordbookTotals";

/** Which page of the Wordbook to load. */
export type WordbookQuery = {
  tab: WordbookTab;
  order: WordbookOrder;
  page: number;
};

/** One page of one Wordbook tab, with the counts the whole Wordbook shows. */
export type Wordbook = {
  /** Items the account has been asked at all. */
  seen: number;
  /** Every item missed at least once. */
  missedCount: number;
  /** Every item answered at least `WORDBOOK.bestMinAnswers` times. */
  bestCount: number;
  /** The page returned: the one asked for, or the last page if that was past the end. */
  page: number;
  pageCount: number;
  /** Up to `WORDBOOK.pageSize` items, in the tab's order; empty when `list` is sent instead. */
  entries: WordbookEntry[];
  /**
   * The tab's whole list, in its order, when it was asked for (while the
   * search or a filter is on, which the browser applies, by its own clock);
   * null when only a page was.
   */
  list: WordbookEntry[] | null;
};

const isPackId = (id: unknown): id is string =>
  typeof id === "string" && listPacks().some((p) => p.id === id);

const querySchema = z.strictObject({
  tab: z.enum(WORDBOOK_TABS),
  order: z.enum(ORDERS),
  page: z.int().min(1),
});

/**
 * One page of the signed-in account's wordbook for one pack, from item
 * stats: grouped, filtered, sorted and paged in the database. A page past the
 * end gives the last page. With `whole`, the tab's whole list instead of a
 * page. Null for a guest or a query the server can't read.
 */
export async function loadWordbook(
  packId: unknown,
  query: unknown,
  whole: unknown = false,
): Promise<Wordbook | null> {
  const userId = await currentUserId();
  const parsed = querySchema.safeParse(query);

  if (
    !userId ||
    !isPackId(packId) ||
    !parsed.success ||
    typeof whole !== "boolean"
  ) {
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
 * Every item of one tab for the signed-in account in one pack, in the tab's
 * order, unpaged, for the Wordbook's search, filters and Anki export. Null for a guest or
 * a query the server can't read.
 */
export async function loadWordbookList(
  packId: unknown,
  tab: unknown,
  order: unknown,
): Promise<WordbookEntry[] | null> {
  const userId = await currentUserId();
  const parsed = querySchema
    .pick({ tab: true, order: true })
    .safeParse({ tab, order });

  if (!userId || !isPackId(packId) || !parsed.success) {
    return null;
  }

  const ids = await loadItemIds(packId);

  return loadTabEntries({ userId, packId, ids, ...parsed.data });
}

/**
 * One item's details from the round log: its right answers in a row, average answer
 * time and the wrong answers given. Null for a guest or an unknown item.
 */
export async function loadWordbookItem(
  packId: unknown,
  itemId: unknown,
): Promise<WordbookDetail | null> {
  const userId = await currentUserId();

  if (
    !userId ||
    !isPackId(packId) ||
    typeof itemId !== "string" ||
    !(await loadItemIds(packId)).has(itemId)
  ) {
    return null;
  }

  return loadItemDetail(userId, packId, itemId);
}
