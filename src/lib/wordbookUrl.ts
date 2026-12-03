import type { WordbookQuery } from "@/server/wordbook";

import { WORDBOOK } from "../config/game.ts";
import {
  GAMES,
  NO_FILTERS,
  ORDERS,
  RUNS,
  WHENS,
  WORDBOOK_TABS,
  type WordbookFilters,
} from "./wordbookFilter.ts";

/**
 * What a Wordbook URL names, past its language pack: the page of a tab the
 * server loads, the search and filters the browser applies, and the row open.
 */
export type WordbookPlace = {
  query: WordbookQuery;
  filters: WordbookFilters;
  /** The item whose row is open, or null. */
  open: string | null;
};

/** A whole Wordbook URL: the language pack (null if missing) and the place in it. */
export type WordbookView = WordbookPlace & { packId: string | null };

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

const pick = <T extends string>(
  v: string | undefined,
  values: readonly T[],
  fallback: T,
): T => values.find((x) => x === v) ?? fallback;

/** A whole number from 1 up, or undefined. */
const counting = (v: string | undefined): number | undefined => {
  const n = Number(v);

  return Number.isInteger(n) && n >= 1 ? n : undefined;
};

/**
 * The Wordbook's URL for one place: `/wordbook?pack=ko&tab=best&order=most&page=2&q=gato&tier=2&open=…`,
 * leaving out MISSED, NEWEST, page 1, every filter that is unset and no open
 * row. It is a URL so the router's own cache and prefetch serve pages
 * already seen or about to be asked for, and Back and reload keep them.
 */
export function wordbookHref(
  packId: string,
  { query: { tab, order, page }, filters, open }: WordbookPlace,
): string {
  const params = new URLSearchParams({ pack: packId });
  const set = (key: string, value: string, unset: string) => {
    if (value !== unset) {
      params.set(key, value);
    }
  };

  set("tab", tab, "missed");
  set("order", order, "newest");
  set("page", String(page), "1");
  set("q", filters.text, NO_FILTERS.text);
  set("game", filters.game, NO_FILTERS.game);
  set("tier", String(filters.tier), String(NO_FILTERS.tier));
  set("when", filters.when, NO_FILTERS.when);
  set("run", filters.run, NO_FILTERS.run);
  set("open", open ?? "", "");

  return `/wordbook?${params}`;
}

/** The search and filters a URL names; When and RUN are MISSED only. */
function readFilters(params: Params, missed: boolean): WordbookFilters {
  return {
    text: (first(params.q) ?? "").slice(0, WORDBOOK.searchMax),
    game: pick(first(params.game), GAMES, NO_FILTERS.game),
    tier: counting(first(params.tier)) ?? NO_FILTERS.tier,
    when: missed ? pick(first(params.when), WHENS, NO_FILTERS.when) : "all",
    run: missed ? pick(first(params.run), RUNS, NO_FILTERS.run) : "any",
  };
}

/**
 * Reads a Wordbook URL's search params; anything missing or unknown falls
 * back to MISSED, NEWEST, page 1, no filters and no open row.
 */
export function readWordbookUrl(params: Params): WordbookView {
  const tab = pick(first(params.tab), WORDBOOK_TABS, "missed");

  return {
    packId: first(params.pack) || null,
    query: {
      tab,
      order: pick(first(params.order), ORDERS, "newest"),
      page: counting(first(params.page)) ?? 1,
    },
    filters: readFilters(params, tab === "missed"),
    open: first(params.open) || null,
  };
}

/**
 * Where Escape takes the Wordbook: the same place with the open row closed;
 * null when no row is open, so Escape is BACK as on every screen.
 */
export const escapePlace = (place: WordbookPlace): WordbookPlace | null =>
  place.open === null ? null : { ...place, open: null };
