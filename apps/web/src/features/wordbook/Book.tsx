"use client";

import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { itemFacts } from "@fluency-arcade/core/features/wordbook/itemFacts";
import type { WordbookEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { Wordbook } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  isFiltering,
  WORDBOOK_TABS as TABS,
  type WordbookTab,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import type { WeekTip } from "@/features/coach/weekSummary";
import type { MissedLists } from "@/features/study/missedLists";
import { wordbookRows } from "@/features/wordbook/wordbookRows";
import type { WordbookPlace } from "@/features/wordbook/wordbookUrl";
import type { Translator } from "@/i18n/translator";

import { TabList, TabPanel, Tabs } from "../../components/ui/Tabs";
import { Empty, LoadFailed } from "./Messages";
import { TabLink } from "./TabLink";
import { TabPage } from "./TabPage";
import { useBook } from "./useBook";
import { useWordbookNav, type WordbookNav } from "./useWordbookNav";
import { WordbookCoach } from "./WordbookCoach";

import w from "./wordbook.module.css";

/** A tab's count: its items, or the matches out of them while its list is filtered. */
function tabCount(
  book: Wordbook,
  tab: WordbookTab,
  matches: { tab: WordbookTab; n: number } | null,
  t: Translator,
) {
  const total = tab === "missed" ? book.missedCount : book.bestCount;

  return matches?.tab === tab
    ? t("wordbook.filteredCount", { n: matches.n, total })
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
      {summary && (
        <WordbookCoach tip={{ kind: "welcome" }} missed={null} only={null} />
      )}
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
  summary,
  missed,
}: {
  /** The URL the server loaded `book` for. */
  loaded: WordbookPlace;
  /** Null for a failed read. */
  book: Wordbook | null;
  /** Stik's weekly summary; null for a failed read. */
  summary: WeekTip | null;
  /** The account's missed items, for practice; null for a failed read. */
  missed: MissedLists | null;
}) {
  const t = useTranslations();

  const { pack } = useBook();
  const router = useRouter();
  const nav = useWordbookNav({ loaded, book });
  const facts = itemFacts(pack);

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
          missed={missed}
          only={practiceOnly(loaded, nav, matches)}
        />
      )}
      <Tabs
        tabs={TABS}
        value={nav.asked.query.tab}
        activationMode="manual"
        className={w.book}
      >
        <TabList label={t("wordbook.tabsLabel")} className={w.tabs}>
          {TABS.map((tab) => (
            <TabLink key={tab} tab={tab} nav={nav}>
              {tab === "missed" ? t("wordbook.missed") : t("wordbook.best")}
              <span className={w.tabCount}>
                {tabCount(
                  book,
                  tab,
                  rows.matches && {
                    tab: loaded.query.tab,
                    n: rows.matches.length,
                  },
                  t,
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
          />
        </TabPanel>
      </Tabs>
    </>
  );
}
