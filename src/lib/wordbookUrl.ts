import type { WordbookQuery } from "@/server/wordbook";

import { ORDERS, WORDBOOK_TABS } from "./wordbookFilter.ts";

/** What a Wordbook URL names: the language pack (null if missing) and the page of a tab. */
export type WordbookView = { packId: string | null; query: WordbookQuery };

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

/**
 * The Wordbook's URL for one page: `/wordbook?pack=ko&tab=best&order=most&page=2`,
 * leaving out MISSED, NEWEST and page 1. The page is a URL so the router's own
 * cache and prefetch serve pages already seen or about to be asked for.
 */
export function wordbookHref(
  packId: string,
  { tab, order, page }: WordbookQuery,
): string {
  const params = new URLSearchParams({ pack: packId });

  if (tab !== "missed") {
    params.set("tab", tab);
  }

  if (order !== "newest") {
    params.set("order", order);
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  return `/wordbook?${params}`;
}

/** The pages either side of `page` that exist, for the router to prefetch. */
export const neighbourPages = (page: number, pageCount: number) =>
  [page + 1, page - 1].filter((at) => at >= 1 && at <= pageCount);

/** Reads a Wordbook URL's search params; anything missing or unknown falls back to MISSED, NEWEST, page 1. */
export function readWordbookUrl(
  params: Record<string, string | string[] | undefined>,
): WordbookView {
  const tab = WORDBOOK_TABS.find((t) => t === first(params.tab)) ?? "missed";
  const order = ORDERS.find((o) => o === first(params.order)) ?? "newest";
  const page = Number(first(params.page));

  return {
    packId: first(params.pack) || null,
    query: { tab, order, page: Number.isInteger(page) && page >= 1 ? page : 1 },
  };
}
