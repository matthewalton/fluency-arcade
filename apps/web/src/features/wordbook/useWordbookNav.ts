import { WORDBOOK } from "@fluency-arcade/core/config/game";
import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type { WordbookGroups } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  isFiltering,
  NO_FILTERS,
  packTiers,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useRouter, useSearchParams } from "next/navigation";
import { type MouseEvent, useOptimistic, useState, useTransition } from "react";

import { writeMemory } from "@/features/wordbook/wordbookMemory";
import {
  readWordbookUrl,
  wordbookHref,
  type WordbookPlace,
} from "@/features/wordbook/wordbookUrl";
import { useEscape } from "@/lib/useEscape";

import { useBook } from "./useBook";

/** The URL's place, with a Difficulty the pack doesn't have read as ALL. */
function placeOf(params: URLSearchParams, tiers: number[]): WordbookPlace {
  const { shown, filters } = readWordbookUrl(Object.fromEntries(params));
  const { tier } = filters;

  return {
    shown,
    filters:
      tier === "all" || tiers.includes(tier)
        ? filters
        : { ...filters, tier: "all" },
  };
}

/**
 * The Wordbook's URL (`wordbookHref`): each group's shown rows, the search
 * and filters. SHOW 20 MORE and CLEAR FILTERS are links to their URL, which
 * the router prefetches and caches like any link. The search box and filters
 * can't be links, so they navigate from here: what they ask for shows at
 * once (`asked`) while `book`, what the server sent, stays, dimmed. While the
 * search or a filter is on, the server sends every item once, and the
 * search, filters and SHOW 20 MORE change only the URL (Next keeps
 * `useSearchParams` in step), with no server call each key. The search and
 * filters are remembered for the pack in this browser. The open row is the
 * browser's alone, never in the URL: opening one renders nothing on the
 * server, and Escape closes it.
 */
export function useWordbookNav({ book }: { book: WordbookGroups | null }) {
  const { pack } = useBook();
  const router = useRouter();
  const tiers = packTiers(pack);
  const [loading, startLoading] = useTransition();
  const [asked, setAsked] = useOptimistic(placeOf(useSearchParams(), tiers));
  const id = pack.meta.id;
  /** Whether the server sent every item, so the browser filters and shows more of them itself. */
  const listed = book?.whole === true;
  /** Whether a change to this place stays in the browser: its matches are here already. */
  const local = (p: WordbookPlace) => isFiltering(p.filters) && listed;
  const [opened, setOpened] = useState<{ itemId: string; at: string } | null>(
    null,
  );
  /** Where a row opened: a new search or filter closes it, SHOW 20 MORE doesn't. */
  const filtersAt = wordbookHref({
    shown: FIRST_SHOWN,
    filters: asked.filters,
  });
  const open = opened?.at === filtersAt ? opened.itemId : null;

  // Escape closes an open row before the top bar's Escape would leave the page.
  useEscape(
    () => {
      setOpened(null);
    },
    { enabled: open !== null, inner: true },
  );

  const go = (next: WordbookPlace) => {
    const href = wordbookHref(next);

    if (local(next)) {
      window.history.replaceState(null, "", href);

      return;
    }

    startLoading(() => {
      setAsked(next);
      router.replace(href, { scroll: false });
    });
  };

  const moreHref = (label: Label) =>
    wordbookHref({
      ...asked,
      shown: {
        ...asked.shown,
        [label]: asked.shown[label] + WORDBOOK.groupMore,
      },
    });

  return {
    asked,
    /** A search or filter change is loading (a link's own load dims its group through CSS). */
    loading,
    tiers,
    /** Whether the rows on screen come from every item, filtered in the browser. */
    listed,
    // Typing and filter toggles replace the URL, so Back doesn't step through each one.
    refine: (filters: WordbookFilters) => {
      go({ shown: FIRST_SHOWN, filters });
      writeMemory(id, filters);
    },
    /** CLEAR FILTERS' link: the plain Wordbook. */
    clearHref: wordbookHref({ shown: FIRST_SHOWN, filters: NO_FILTERS }),
    /** Following CLEAR FILTERS forgets the search and filters. */
    forget: () => writeMemory(id, null),
    moreHref,
    /** SHOW 20 MORE's press: while filtered, every match is here already, so it changes only the URL. */
    onMore: (e: MouseEvent, label: Label) => {
      if (local(asked)) {
        e.preventDefault();
        window.history.pushState(null, "", moreHref(label));
      }
    },
    /** The item whose row is open, or null. */
    open,
    /** A row's press: opens it, or closes it when it is the open one. */
    toggle: (itemId: string) => {
      setOpened(open === itemId ? null : { itemId, at: filtersAt });
    },
  };
}

export type WordbookNav = ReturnType<typeof useWordbookNav>;
