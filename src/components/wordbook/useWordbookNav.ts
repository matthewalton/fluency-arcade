import { useRouter, useSearchParams } from "next/navigation";
import {
  type MouseEvent,
  type RefObject,
  useMemo,
  useOptimistic,
  useState,
  useTransition,
} from "react";

import { useEscape } from "@/lib/useEscape";
import {
  isFiltering,
  type WordbookFilters,
  type WordbookOrder,
} from "@/lib/wordbookFilter";
import { NO_MEMORY, packTiers, writeMemory } from "@/lib/wordbookMemory";
import {
  readWordbookUrl,
  wordbookHref,
  type WordbookPlace,
} from "@/lib/wordbookUrl";
import type { Wordbook } from "@/server/wordbook";

import { useBook } from "./useBook";

/** The URL's place, with a Difficulty the pack doesn't have read as ALL. */
function placeOf(params: URLSearchParams, tiers: number[]): WordbookPlace {
  const { query, filters } = readWordbookUrl(Object.fromEntries(params));
  const { tier } = filters;

  return {
    query,
    filters:
      tier === "all" || tiers.includes(tier)
        ? filters
        : { ...filters, tier: "all" },
  };
}

/**
 * The Wordbook's URL (`wordbookHref`): the tab, ORDER, page, search and
 * filters. Tabs, pages, rows and CLEAR FILTERS are links to their URL,
 * which the router prefetches and caches like any link. The ORDER select and
 * the search box can't be links, so they navigate from here: what they ask
 * for shows at once (`asked`) while `book`, what the server sent for
 * `loaded`, stays, dimmed. While the search or a filter is on, the server
 * sends the tab's whole list once, and the search, filters and their pages
 * change only the URL (Next keeps `useSearchParams` in step), with no server
 * call each key. Each tab keeps its search, filters and ORDER in this
 * browser. The open row is the browser's alone, never in the URL: opening one
 * renders nothing on the server, and Escape closes it.
 */
export function useWordbookNav({
  loaded,
  book,
  listRef,
}: {
  loaded: WordbookPlace;
  book: Wordbook | null;
  listRef: RefObject<HTMLOListElement | null>;
}) {
  const { pack } = useBook();
  const router = useRouter();
  const tiers = useMemo(() => packTiers(pack), [pack]);
  const [loading, startLoading] = useTransition();
  const [asked, setAsked] = useOptimistic(placeOf(useSearchParams(), tiers));
  const id = pack.meta.id;
  /** Whether the server sent this place's whole list, so the browser filters and pages it. */
  const listed = (p: WordbookPlace) =>
    book?.list != null &&
    p.query.tab === loaded.query.tab &&
    p.query.order === loaded.query.order;
  /** Whether a change to this place stays in the browser: its filtered list is here already. */
  const local = (p: WordbookPlace) => isFiltering(p.filters) && listed(p);
  const here = wordbookHref(asked);
  const [opened, setOpened] = useState<{ itemId: string; at: string } | null>(
    null,
  );
  /** The open row, only at the place it opened in: a new tab, page, ORDER, search or filter closes it. */
  const open = opened?.at === here ? opened.itemId : null;

  // Escape closes an open row before the top bar's Escape would leave the page.
  useEscape(
    () => {
      setOpened(null);
    },
    { enabled: open !== null, inner: true },
  );

  const go = (next: WordbookPlace, history: "push" | "replace") => {
    const href = wordbookHref(next);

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

  /** The first page of the list asked for, in a new ORDER or filters. */
  const firstPage = (order: WordbookOrder, filters: WordbookFilters) => ({
    query: { ...asked.query, order, page: 1 },
    filters,
  });
  const pageHref = (to: number) =>
    wordbookHref({ ...asked, query: { ...asked.query, page: to } });

  return {
    asked,
    /** An ORDER or search change is loading (a link's own load dims the list through CSS). */
    loading,
    tiers,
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
    clearHref: wordbookHref(firstPage(NO_MEMORY.order, NO_MEMORY.filters)),
    /** Following CLEAR FILTERS forgets the tab's search, filters and ORDER. */
    forget: () => writeMemory(id, asked.query.tab, null),
    pageHref,
    /**
     * A page link's press: the list scrolls back into view, and a filtered
     * list's pages, all in the browser already, change only the URL.
     */
    onPage: (e: MouseEvent, to: number) => {
      const next = { ...asked, query: { ...asked.query, page: to } };

      if (local(next)) {
        e.preventDefault();
        window.history.pushState(null, "", pageHref(to));
      }

      const list = listRef.current;

      if (list && list.getBoundingClientRect().top < 0) {
        list.scrollIntoView({ block: "start" });
      }
    },
    /** The item whose row is open, or null. */
    open,
    /** A row's press: opens it, or closes it when it is the open one. */
    toggle: (itemId: string) => {
      setOpened(open === itemId ? null : { itemId, at: here });
    },
  };
}

export type WordbookNav = ReturnType<typeof useWordbookNav>;
