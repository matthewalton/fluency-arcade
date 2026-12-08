import type {
  AppWordbook,
  WordbookDetail,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  appWordbookFromJson,
  wordStatsFromJson,
} from "@fluency-arcade/core/features/wordbook/wordbookJson";
import { queryOptions } from "@tanstack/react-query";

import { api } from "@/features/account/api";

/**
 * The signed-in account's Wordbook in one pack: every item grouped by label,
 * with FOCUS TODAY and PROGRESS. The app shows each group's first rows and
 * applies the search and filters itself, by the web's rules. Read again
 * when the app comes back to the front (`focusManager` in `_layout.tsx`), so
 * games played on the web show.
 */
export const wordbookQuery = (packId: string) =>
  queryOptions({
    queryKey: ["wordbook", packId],
    queryFn: async (): Promise<AppWordbook> => {
      const response = await api(
        `/api/packs/${encodeURIComponent(packId)}/wordbook`,
      );
      const book = appWordbookFromJson(await response.json());

      if (!book) {
        throw new Error("Not a Wordbook");
      }

      return book;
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
