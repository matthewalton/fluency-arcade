import type {
  Wordbook,
  WordbookDetail,
  WordbookEntry,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import type {
  WordbookOrder,
  WordbookTab,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import {
  entriesFromJson,
  wordbookFromJson,
  wordStatsFromJson,
} from "@fluency-arcade/core/features/wordbook/wordbookJson";
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";

import { api } from "@/features/account/api";

/** The Wordbook routes of one pack. */
const wordbookPath = (packId: string) =>
  `/api/packs/${encodeURIComponent(packId)}/wordbook`;

/**
 * A tab of the signed-in account's Wordbook, a page at a time, in the web's
 * page size: the list asks for the next page as the player scrolls to its
 * end. Each page carries the whole Wordbook's counts. Read again when the
 * app comes back to the front (`focusManager` in `_layout.tsx`), so games
 * played on the web show.
 */
export const wordbookPagesQuery = (
  packId: string,
  tab: WordbookTab,
  order: WordbookOrder,
) =>
  infiniteQueryOptions({
    queryKey: ["wordbook", packId, tab, order],
    queryFn: async ({ pageParam }): Promise<Wordbook> => {
      const response = await api(
        `${wordbookPath(packId)}?tab=${tab}&order=${order}&page=${String(pageParam)}`,
      );
      const book = wordbookFromJson(await response.json());

      if (!book) {
        throw new Error("Not a Wordbook page");
      }

      return book;
    },
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.page < last.pageCount ? last.page + 1 : undefined,
  });

/** A tab's whole list, which the search and filters narrow on the device, as the web's do. */
export const wordbookListQuery = (
  packId: string,
  tab: WordbookTab,
  order: WordbookOrder,
) =>
  queryOptions({
    queryKey: ["wordbook", packId, tab, order, "list"],
    queryFn: async (): Promise<WordbookEntry[]> => {
      const response = await api(
        `${wordbookPath(packId)}/list?tab=${tab}&order=${order}`,
      );
      const entries = entriesFromJson(await response.json());

      if (!entries) {
        throw new Error("Not a Wordbook list");
      }

      return entries;
    },
  });

/** An opened row's stats, from the web's own word stats route. */
export const wordStatsQuery = (packId: string, itemId: string) =>
  queryOptions({
    queryKey: ["word-stats", packId, itemId],
    queryFn: async (): Promise<WordbookDetail> => {
      const response = await api(
        `/api/packs/${encodeURIComponent(packId)}/words/${encodeURIComponent(itemId)}/stats`,
      );
      const stats = wordStatsFromJson(await response.json());

      if (!stats) {
        throw new Error("Not word stats");
      }

      return stats;
    },
  });
