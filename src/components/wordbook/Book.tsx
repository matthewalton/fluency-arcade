"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef } from "react";

import { WORDBOOK } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import type { WeekTip } from "@/lib/weekSummary";
import {
  isFiltering,
  WORDBOOK_TABS as TABS,
  type WordbookTab,
} from "@/lib/wordbookFilter";
import { wordbookRows } from "@/lib/wordbookRows";
import type { WordbookPlace } from "@/lib/wordbookUrl";
import type { WordbookDetail } from "@/server/data/wordbookDetail";
import type { WordbookEntry } from "@/server/data/wordbookTotals";
import type { Wordbook } from "@/server/wordbook";

import { TabList, TabPanel, Tabs } from "../ui/Tabs";
import { itemFacts } from "./itemFacts";
import { Empty, LoadFailed } from "./Messages";
import { TabLink } from "./TabLink";
import { TabPage } from "./TabPage";
import { useBook } from "./useBook";
import { useWordbookNav, type WordbookNav } from "./useWordbookNav";
import { WordbookCoach } from "./WordbookCoach";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/** A tab's count: its items, or the matches out of them while its list is filtered. */
function tabCount(
  book: Wordbook,
  tab: WordbookTab,
  matches: { tab: WordbookTab; n: number } | null,
) {
  const total = tab === "missed" ? book.missedCount : book.bestCount;

  return matches?.tab === tab
    ? fill(s.filteredCount, { n: matches.n, total })
    : total;
}

/**
 * The rows on screen, and what practice and the export take: null when not
 * filtering, "loading" until the matches for the tab and filters asked for
 * are here. Until the list asked for arrives, the rows stay the ones the
 * server sent, as it sent them.
 */
function shownRows(
  book: Wordbook,
  loaded: WordbookPlace,
  nav: WordbookNav,
  facts: ReturnType<typeof itemFacts>,
) {
  const shown = nav.listed ? nav.asked : loaded;
  const rows = wordbookRows(book, {
    filters: shown.filters,
    page: shown.query.page,
    size: WORDBOOK.pageSize,
    facts,
  });
  const matches =
    nav.asked.query.tab !== loaded.query.tab ||
    (isFiltering(nav.asked.filters) && !nav.listed)
      ? ("loading" as const)
      : rows.matches;

  return { rows, matches };
}

/** What practice takes: MISSED's matches while that tab is filtered, else every missed item (null). */
function practiceOnly(
  loaded: WordbookPlace,
  nav: WordbookNav,
  matches: WordbookEntry[] | "loading" | null,
) {
  if (loaded.query.tab !== "missed" || nav.asked.query.tab !== "missed") {
    return null;
  }

  return Array.isArray(matches) ? matches.map((e) => e.itemId) : matches;
}

/**
 * No words yet: Stik's welcome, when the summary loaded, has the one PLAY.
 * It is the welcome even if the summary saw rounds the Wordbook doesn't list.
 */
function NoWords({ summary }: { summary: WeekTip | null }) {
  return (
    <>
      {summary && <WordbookCoach tip={{ kind: "welcome" }} only={null} />}
      <div className={w.panel}>
        <Empty play={!summary} />
      </div>
    </>
  );
}

/**
 * One account's Wordbook in one pack, the place the URL names
 * (`wordbookHref`), streamed in from the server: MISSED and BEST tabs over
 * one panel. Every change is the URL (`useWordbookNav`); the rows are the
 * server's page, or the browser's page of the tab's whole list through the
 * search and filters (`wordbookRows`).
 */
export function Book({
  loaded,
  book,
  detail,
  summary,
}: {
  /** The URL the server loaded `book` and `detail` for. */
  loaded: WordbookPlace;
  /** Null for a failed read. */
  book: Wordbook | null;
  /** The open row's details, streaming in; null when no row is open. */
  detail: Promise<WordbookDetail | null> | null;
  /** Stik's weekly summary; null for a failed read. */
  summary: WeekTip | null;
}) {
  const { pack } = useBook();
  const router = useRouter();
  const listRef = useRef<HTMLOListElement>(null);
  const nav = useWordbookNav({ loaded, book, listRef });
  const facts = useMemo(() => itemFacts(pack), [pack]);

  if (!book) {
    return (
      <div className={w.panel}>
        <LoadFailed onRetry={() => router.refresh()} />
      </div>
    );
  }

  if (book.seen === 0) {
    return <NoWords summary={summary} />;
  }

  const { rows, matches } = shownRows(book, loaded, nav, facts);

  return (
    <>
      {summary && (
        <WordbookCoach
          tip={summary}
          only={practiceOnly(loaded, nav, matches)}
        />
      )}
      <Tabs
        tabs={TABS}
        value={nav.asked.query.tab}
        activationMode="manual"
        className={w.book}
      >
        <TabList label={s.tabsLabel} className={w.tabs}>
          {TABS.map((t) => (
            <TabLink key={t} tab={t} nav={nav}>
              {t === "missed" ? s.missed : s.best}
              <span className={w.tabCount}>
                {tabCount(
                  book,
                  t,
                  rows.matches && {
                    tab: loaded.query.tab,
                    n: rows.matches.length,
                  },
                )}
              </span>
            </TabLink>
          ))}
        </TabList>

        <TabPanel value={nav.asked.query.tab} className={w.panel}>
          {/* Keyed by tab, so an export failure or an export in progress stays with its tab. */}
          <TabPage
            key={loaded.query.tab}
            book={book}
            loaded={loaded}
            rows={rows}
            matches={matches}
            nav={nav}
            detail={detail}
            listRef={listRef}
          />
        </TabPanel>
      </Tabs>
    </>
  );
}
