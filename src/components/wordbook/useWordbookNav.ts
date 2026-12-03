import { useRouter } from "next/navigation";
import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useMemo,
  useOptimistic,
  useTransition,
} from "react";

import {
  ORDERS,
  type WordbookFilters,
  type WordbookOrder,
  type WordbookTab,
} from "@/lib/wordbookFilter";
import { NO_MEMORY, readMemory, writeMemory } from "@/lib/wordbookMemory";
import { neighbourPages, wordbookHref } from "@/lib/wordbookUrl";
import type { LanguagePack } from "@/packs/types";
import type { Wordbook, WordbookQuery } from "@/server/wordbook";

import { useBook } from "./useBook";

/** The tiers a pack has, easiest first. */
const tiersOf = (pack: LanguagePack): number[] =>
  [...new Set([...pack.words, ...pack.grammar].map((i) => i.tier))].sort(
    (a, b) => a - b,
  );

/**
 * The Wordbook's URL as the player changes it. The tab, ORDER, page, search
 * and filters are all the URL (`wordbookHref`), so each change is a
 * navigation: the router keeps pages already seen and prefetches the ones
 * either side. What was asked for shows at once (`asked`); `query` is what the
 * rows on screen were loaded for, which stay, dimmed, while the next loads.
 * Each tab keeps its search, filters and ORDER in this browser, and opens in
 * them.
 */
export function useWordbookNav({
  packId,
  query,
  book,
  listRef,
}: {
  packId: string | null;
  query: WordbookQuery;
  book: Wordbook | null | undefined;
  listRef: RefObject<HTMLOListElement | null>;
}) {
  const { pack } = useBook();
  const router = useRouter();
  const tiers = useMemo(() => tiersOf(pack), [pack]);
  const [loading, startLoading] = useTransition();
  const [asked, setAsked] = useOptimistic(query);
  const id = pack.meta.id;
  const hrefOf = (q: WordbookQuery) => wordbookHref(id, q);
  /** A tab's page 1, in the search, filters and ORDER this browser remembers for it. */
  const remembered = (tab: WordbookTab): WordbookQuery => {
    const { filters, order } = readMemory(id, tab, tiers);

    return { tab, order, page: 1, filters };
  };

  // A URL without this pack (first visit, or the language changed) opens on
  // MISSED, page 1, as this browser remembers it.
  const wrongPack = packId !== id;
  const openMissed = useEffectEvent(() =>
    router.replace(hrefOf(remembered("missed"))),
  );

  useEffect(() => {
    if (wrongPack) {
      openMissed();
    }
  }, [wrongPack, id]);

  // Once a page is on screen, the router fetches the pages either side of it.
  const page = book?.page ?? 0;
  const pageCount = book?.pageCount ?? 0;
  const listHref = hrefOf({ ...query, page: 1 });
  const prefetchPage = useEffectEvent((at: number) =>
    router.prefetch(hrefOf({ ...query, page: at })),
  );

  useEffect(() => {
    for (const at of neighbourPages(page, pageCount)) {
      prefetchPage(at);
    }
  }, [page, pageCount, listHref]);

  const go = (next: WordbookQuery, history: "push" | "replace") => {
    startLoading(() => {
      setAsked(next);
      router[history](hrefOf(next), { scroll: false });
    });
  };

  const remember = (filters: WordbookFilters, order: WordbookOrder) =>
    writeMemory(id, asked.tab, { filters, order });

  return {
    asked,
    loading,
    wrongPack,
    tiers,
    /** The URL asked for, so what belongs to one page (an opened row) closes when it changes. */
    askedHref: hrefOf(asked),
    /** Whether the rows on screen are the list asked for (any page of it). */
    settled: hrefOf({ ...asked, page: 1 }) === listHref,
    pick: (tab: WordbookTab) => go(remembered(tab), "push"),
    reorder: (order: WordbookOrder) => {
      go({ ...asked, order, page: 1 }, "push");
      remember(asked.filters, order);
    },
    // Typing and filter toggles replace the URL, so Back doesn't step through each one.
    refine: (filters: WordbookFilters) => {
      go({ ...asked, filters, page: 1 }, "replace");
      remember(filters, asked.order);
    },
    // CLEAR FILTERS forgets the tab's search, filters and ORDER, back to the plain list.
    clear: () => {
      go({ ...asked, ...NO_MEMORY, page: 1 }, "push");
      writeMemory(id, asked.tab, null);
    },
    turn: (to: number) => {
      if (loading || !book || to < 1 || to > book.pageCount) {
        return;
      }

      go({ ...query, page: to }, "push");

      const list = listRef.current;

      if (list && list.getBoundingClientRect().top < 0) {
        list.scrollIntoView({ block: "start" });
      }
    },
    // Hovering or focusing a tab or the ORDER select fetches what it leads to.
    prefetchTab: (tab: WordbookTab) => router.prefetch(hrefOf(remembered(tab))),
    prefetchOrders: () => {
      for (const order of ORDERS) {
        if (order !== query.order) {
          router.prefetch(hrefOf({ ...query, order, page: 1 }));
        }
      }
    },
  };
}

export type WordbookNav = ReturnType<typeof useWordbookNav>;
