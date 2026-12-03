"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";

import { fill, strings } from "@/i18n/strings";
import { WORDBOOK_TABS as TABS, type WordbookTab } from "@/lib/wordbookFilter";
import type { Wordbook, WordbookQuery } from "@/server/wordbook";

import { Tab, TabList, TabPanel, Tabs } from "../ui/Tabs";
import { Empty, LoadFailed, WordbookLoading } from "./Messages";
import { TabPage } from "./TabPage";
import { useBook } from "./useBook";
import { useRowDetail } from "./useRowDetail";
import { useWordbookNav } from "./useWordbookNav";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/** A tab's count: its items, or the matches out of them while its list is filtered. */
function tabCount(book: Wordbook, tab: WordbookTab, loaded: WordbookTab) {
  const total = tab === "missed" ? book.missedCount : book.bestCount;

  return book.matches && tab === loaded
    ? fill(s.filteredCount, { n: book.matches.length, total })
    : total;
}

/**
 * One account's Wordbook in one pack, the page the URL names (`wordbookHref`),
 * rendered on the server and streamed in: MISSED and BEST tabs over one
 * panel. Turning a page, a tab, the ORDER, the search or a filter is a
 * navigation (`useWordbookNav`); each row opens to show its stats
 * (`useRowDetail`).
 */
export function Book({
  packId,
  query,
  book,
}: {
  packId: string | null;
  query: WordbookQuery;
  /** Null for a failed read; undefined while the URL names no pack yet. */
  book: Wordbook | null | undefined;
}) {
  const { pack } = useBook();
  const router = useRouter();
  const listRef = useRef<HTMLOListElement>(null);
  const nav = useWordbookNav({ packId, query, book, listRef });
  const rows = useRowDetail(pack.meta.id, nav.askedHref);

  if (nav.wrongPack || book === undefined) {
    return <WordbookLoading />;
  }

  if (!book) {
    return (
      <div className={w.panel}>
        <LoadFailed onRetry={() => router.refresh()} />
      </div>
    );
  }

  if (book.seen === 0) {
    return (
      <div className={w.panel}>
        <Empty />
      </div>
    );
  }

  return (
    <Tabs
      tabs={TABS}
      value={nav.asked.tab}
      onValueChange={nav.pick}
      className={w.book}
    >
      <TabList label={s.tabsLabel} className={w.tabs}>
        {TABS.map((t) => (
          <Tab
            key={t}
            value={t}
            className={w.tab}
            onPointerEnter={() => nav.prefetchTab(t)}
            onFocus={() => nav.prefetchTab(t)}
          >
            {t === "missed" ? s.missed : s.best}
            <span className={w.tabCount}>{tabCount(book, t, query.tab)}</span>
          </Tab>
        ))}
      </TabList>

      <TabPanel value={nav.asked.tab} className={w.panel}>
        {/* Keyed by tab, so an export failure or an export in progress stays with its tab. */}
        <TabPage
          key={query.tab}
          book={book}
          query={query}
          nav={nav}
          rows={rows}
          listRef={listRef}
        />
      </TabPanel>
    </Tabs>
  );
}
