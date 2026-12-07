import {
  filterEntries,
  isFiltering,
  type ItemFacts,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import { pageWindow } from "../../lib/paging.ts";

/**
 * Which rows a Wordbook tab shows. Without the whole list, the page the
 * server sent. With it (sent while the search or a filter is on), the
 * browser filters it, by the player's own clock for When, and pages the
 * matches; `matches` is every one, for practice and the Anki export, and
 * null when nothing is filtering.
 */
export function wordbookRows<
  E extends Parameters<typeof filterEntries>[0][number],
>(
  sent: { entries: E[]; page: number; pageCount: number; list: E[] | null },
  asked: {
    filters: WordbookFilters;
    page: number;
    size: number;
    facts: (itemId: string) => ItemFacts | undefined;
    now?: Date;
  },
): { entries: E[]; page: number; pageCount: number; matches: E[] | null } {
  const { entries, page: sentPage, pageCount: sentCount, list } = sent;

  if (!list) {
    return { entries, page: sentPage, pageCount: sentCount, matches: null };
  }

  const matches = isFiltering(asked.filters)
    ? filterEntries(list, asked.filters, asked.facts, asked.now)
    : null;
  const rows = matches ?? list;
  const { page, pageCount, offset } = pageWindow(
    asked.page,
    rows.length,
    asked.size,
  );

  return {
    entries: rows.slice(offset, offset + asked.size),
    page,
    pageCount,
    matches,
  };
}
