import { useRouter, useSearchParams } from "next/navigation";
import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useMemo,
  useOptimistic,
  useTransition,
} from "react";

import {
  isFiltering,
  ORDERS,
  type WordbookFilters,
  type WordbookOrder,
  type WordbookTab,
} from "@/lib/wordbookFilter";
import { NO_MEMORY, readMemory, writeMemory } from "@/lib/wordbookMemory";
import {
  neighbourPages,
  readWordbookUrl,
  wordbookHref,
  type WordbookPlace,
  type WordbookView,
} from "@/lib/wordbookUrl";
import type { LanguagePack } from "@/packs/types";
import type { Wordbook } from "@/server/wordbook";

import { useBook } from "./useBook";

/** The tiers a pack has, easiest first. */
const tiersOf = (pack: LanguagePack): number[] =>
  [...new Set([...pack.words, ...pack.grammar].map((i) => i.tier))].sort(
    (a, b) => a - b,
  );

/** The URL's place, with a Difficulty the pack doesn't have read as ALL. */
function placeOf(params: URLSearchParams, tiers: number[]): WordbookPlace {
  const { query, filters, open } = readWordbookUrl(Object.fromEntries(params));
  const { tier } = filters;

  return {
    query,
    filters:
      tier === "all" || tiers.includes(tier)
        ? filters
        : { ...filters, tier: "all" },
    open,
  };
}

/**
 * The Wordbook's URL as the player changes it (`wordbookHref`): the tab,
 * ORDER, page, search, filters and open row. What was asked for shows at
 * once (`asked`); `loaded` is what the server sent `book` for, which stays,
 * dimmed, while the next loads. A tab, ORDER, unfiltered page or row is a
 * navigation, so the router keeps pages already seen and prefetches the ones
 * either side. While the search or a filter is on, the server sends the tab's
 * whole list once, and the search, filters and their pages change only the
 * URL (Next keeps `useSearchParams` in step), with no server call each key.
 * Each tab keeps its search, filters and ORDER in this browser, and opens in
 * them.
 */
export function useWordbookNav({
  loaded,
  book,
  listRef,
}: {
  loaded: WordbookView;
  book: Wordbook | null | undefined;
  listRef: RefObject<HTMLOListElement | null>;
}) {
  const { pack } = useBook();
  const router = useRouter();
  const tiers = useMemo(() => tiersOf(pack), [pack]);
  const [loading, startLoading] = useTransition();
  const [asked, setAsked] = useOptimistic(placeOf(useSearchParams(), tiers));
  const id = pack.meta.id;
  const hrefOf = (p: WordbookPlace) => wordbookHref(id, p);
  /** A tab's page 1, in the search, filters and ORDER this browser remembers for it. */
  const remembered = (tab: WordbookTab): WordbookPlace => {
    const { filters, order } = readMemory(id, tab, tiers);

    return { query: { tab, order, page: 1 }, filters, open: null };
  };
  /** Whether the server sent this place's whole list, so the browser filters and pages it. */
  const listed = (p: WordbookPlace) =>
    book?.list != null &&
    p.query.tab === loaded.query.tab &&
    p.query.order === loaded.query.order;

  // A URL without this pack (first visit, or the language changed) opens on
  // MISSED, page 1, as this browser remembers it.
  const wrongPack = loaded.packId !== id;
  const openMissed = useEffectEvent(() =>
    router.replace(hrefOf(remembered("missed"))),
  );

  useEffect(() => {
    if (wrongPack) {
      openMissed();
    }
  }, [wrongPack, id]);

  // Once a server page is on screen, the router fetches the pages either side of it.
  const serverPaged = book != null && book.list == null;
  const page = serverPaged ? book.page : 0;
  const pageCount = serverPaged ? book.pageCount : 0;
  const loadedHref = hrefOf(loaded);
  const prefetchPage = useEffectEvent((at: number) =>
    router.prefetch(
      hrefOf({ ...loaded, query: { ...loaded.query, page: at }, open: null }),
    ),
  );

  useEffect(() => {
    for (const at of neighbourPages(page, pageCount)) {
      prefetchPage(at);
    }
  }, [page, pageCount, loadedHref]);

  const go = (next: WordbookPlace, history: "push" | "replace") => {
    const href = hrefOf(next);

    if (next.open === null && isFiltering(next.filters) && listed(next)) {
      window.history[history === "push" ? "pushState" : "replaceState"](
        null,
        "",
        href,
      );

      return;
    }

    startLoading(() => {
      setAsked(next);
      router[history](href, { scroll: false });
    });
  };

  /** The first page of the list asked for, in a new ORDER or filters; any open row closes. */
  const firstPage = (order: WordbookOrder, filters: WordbookFilters) => ({
    query: { ...asked.query, order, page: 1 },
    filters,
    open: null,
  });

  return {
    asked,
    loading,
    wrongPack,
    tiers,
    /** Whether the rows on screen come from the whole list of the tab and ORDER asked for. */
    listed: listed(asked),
    pick: (tab: WordbookTab) => go(remembered(tab), "push"),
    reorder: (order: WordbookOrder) => {
      go(firstPage(order, asked.filters), "push");
      writeMemory(id, asked.query.tab, { filters: asked.filters, order });
    },
    // Typing and filter toggles replace the URL, so Back doesn't step through each one.
    refine: (filters: WordbookFilters) => {
      go(firstPage(asked.query.order, filters), "replace");
      writeMemory(id, asked.query.tab, { filters, order: asked.query.order });
    },
    // CLEAR FILTERS forgets the tab's search, filters and ORDER, back to the plain list.
    clear: () => {
      go(firstPage(NO_MEMORY.order, NO_MEMORY.filters), "push");
      writeMemory(id, asked.query.tab, null);
    },
    /** Turns to a page of the `pageCount` on screen; ignored while one loads or past either end. */
    turn: (to: number, pages: number) => {
      if (loading || to < 1 || to > pages) {
        return;
      }

      go({ ...asked, query: { ...asked.query, page: to }, open: null }, "push");

      const list = listRef.current;

      if (list && list.getBoundingClientRect().top < 0) {
        list.scrollIntoView({ block: "start" });
      }
    },
    // A row opens in place: the URL is replaced, so Back leaves the page rather than closing it.
    toggle: (itemId: string) =>
      go({ ...asked, open: asked.open === itemId ? null : itemId }, "replace"),
    // Hovering or focusing a tab or the ORDER select fetches what it leads to.
    prefetchTab: (tab: WordbookTab) => router.prefetch(hrefOf(remembered(tab))),
    prefetchOrders: () => {
      for (const order of ORDERS) {
        if (order !== asked.query.order) {
          router.prefetch(hrefOf(firstPage(order, asked.filters)));
        }
      }
    },
  };
}

export type WordbookNav = ReturnType<typeof useWordbookNav>;
