import { useRouter, useSearchParams } from "next/navigation";
import {
  type MouseEvent,
  type RefObject,
  useEffect,
  useEffectEvent,
  useMemo,
  useOptimistic,
  useTransition,
} from "react";

import { useEscape } from "@/lib/useEscape";
import {
  isFiltering,
  type WordbookFilters,
  type WordbookOrder,
} from "@/lib/wordbookFilter";
import { NO_MEMORY, readMemory, writeMemory } from "@/lib/wordbookMemory";
import {
  escapePlace,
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
 * The Wordbook's URL (`wordbookHref`): the tab, ORDER, page, search, filters
 * and open row. Tabs, pages, rows and CLEAR FILTERS are links to their URL,
 * which the router prefetches and caches like any link. The ORDER select and
 * the search box can't be links, so they navigate from here: what they ask
 * for shows at once (`asked`) while `book`, what the server sent for
 * `loaded`, stays, dimmed. While the search or a filter is on, the server
 * sends the tab's whole list once, and the search, filters and their pages
 * change only the URL (Next keeps `useSearchParams` in step), with no server
 * call each key. Each tab keeps its search, filters and ORDER in this
 * browser. Escape closes an open row.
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
  /** Whether the server sent this place's whole list, so the browser filters and pages it. */
  const listed = (p: WordbookPlace) =>
    book?.list != null &&
    p.query.tab === loaded.query.tab &&
    p.query.order === loaded.query.order;
  /** Whether a change to this place stays in the browser: its filtered list is here already. */
  const local = (p: WordbookPlace) =>
    p.open === null && isFiltering(p.filters) && listed(p);

  // A URL without this pack (first visit, or the language changed) opens on
  // MISSED, page 1, as this browser remembers it.
  const wrongPack = loaded.packId !== id;
  const openMissed = useEffectEvent(() => {
    const { filters, order } = readMemory(id, "missed", tiers);

    router.replace(
      hrefOf({ query: { tab: "missed", order, page: 1 }, filters, open: null }),
    );
  });

  useEffect(() => {
    if (wrongPack) {
      openMissed();
    }
  }, [wrongPack, id]);

  // Escape closes an open row before the top bar's Escape would leave the page.
  const closed = escapePlace(asked);

  useEscape(
    () => {
      if (closed) {
        router.replace(hrefOf(closed), { scroll: false });
      }
    },
    { enabled: closed !== null, inner: true },
  );

  const go = (next: WordbookPlace, history: "push" | "replace") => {
    const href = hrefOf(next);

    if (local(next)) {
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
  const pageHref = (to: number) =>
    hrefOf({ ...asked, query: { ...asked.query, page: to }, open: null });

  return {
    asked,
    /** An ORDER or search change is loading (a link's own load dims the list through CSS). */
    loading,
    wrongPack,
    tiers,
    hrefOf,
    /** Whether the rows on screen come from the whole list of the tab and ORDER asked for. */
    listed: listed(asked),
    reorder: (order: WordbookOrder) => {
      go(firstPage(order, asked.filters), "push");
      writeMemory(id, asked.query.tab, { filters: asked.filters, order });
    },
    // Typing and filter toggles replace the URL, so Back doesn't step through each one.
    refine: (filters: WordbookFilters) => {
      go(firstPage(asked.query.order, filters), "replace");
      writeMemory(id, asked.query.tab, { filters, order: asked.query.order });
    },
    /** CLEAR FILTERS' link: the tab's plain list. */
    clearHref: hrefOf(firstPage(NO_MEMORY.order, NO_MEMORY.filters)),
    /** Following CLEAR FILTERS forgets the tab's search, filters and ORDER. */
    forget: () => writeMemory(id, asked.query.tab, null),
    pageHref,
    /**
     * A page link's press: the list scrolls back into view, and a filtered
     * list's pages, all in the browser already, change only the URL.
     */
    onPage: (e: MouseEvent, to: number) => {
      const next = { ...asked, query: { ...asked.query, page: to } };

      if (local({ ...next, open: null })) {
        e.preventDefault();
        window.history.pushState(null, "", pageHref(to));
      }

      const list = listRef.current;

      if (list && list.getBoundingClientRect().top < 0) {
        list.scrollIntoView({ block: "start" });
      }
    },
    /** A row's link: opens it, or closes it when it is the open one. */
    rowHref: (itemId: string) =>
      hrefOf({ ...asked, open: asked.open === itemId ? null : itemId }),
  };
}

export type WordbookNav = ReturnType<typeof useWordbookNav>;
