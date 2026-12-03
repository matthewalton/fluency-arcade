"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";

import { DIFFICULTIES, MAX_TIER, WORDBOOK } from "@/config/game";
import { langText, type PromptKind } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import { dateText, daysSince } from "@/lib/dates";
import { pageWindow } from "@/lib/paging";
import {
  filterEntries,
  GAME_MINIGAME,
  type GameFilter,
  isFiltering,
  type ItemFacts,
  longestRun,
  ORDERS,
  type RunFilter,
  RUNS,
  type WhenFilter,
  WHENS,
  WORDBOOK_TABS as TABS,
  type WordbookFilters,
  type WordbookOrder,
  type WordbookTab,
} from "@/lib/wordbookFilter";
import { NO_MEMORY, readMemory, writeMemory } from "@/lib/wordbookMemory";
import { neighbourPages, wordbookHref } from "@/lib/wordbookUrl";
import { findItem } from "@/packs";
import type { LanguagePack } from "@/packs/types";
import {
  loadWordbookItem,
  loadWordbookList,
  type Wordbook,
  type WordbookDetail,
  type WordbookEntry,
  type WordbookQuery,
} from "@/server/wordbook";

import { AreaScreen } from "./AreaScreen";
import { BookIcon } from "./BookIcon";
import { LangSpan } from "./LangSpan";
import type { ContentAreaProps } from "./MenuScreen";
import { PracticeMissed } from "./PracticeMissed";
import { ErrorStik } from "./Stik";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { Tab, TabList, TabPanel, Tabs } from "./ui/Tabs";
import { ToggleGroup } from "./ui/ToggleGroup";

import styles from "./game.module.css";
import w from "./wordbook.module.css";

const s = strings.wordbook;
const METER_SQUARES = 5;
const ORDER_NAMES: Record<WordbookOrder, string> = {
  newest: s.newest,
  oldest: s.oldest,
  most: s.mostMissed,
  slowest: s.slowest,
  tooSlow: s.tooSlowOrder,
};
/** The ORDER the select's value names (it only ever holds one of the options). */
const pickOrder = (v: string): WordbookOrder =>
  ORDERS.find((o) => o === v) ?? "newest";
const WHEN_NAMES: Record<WhenFilter, string> = {
  all: s.filterAll,
  "7": s.when7,
  "30": s.when30,
};
const RUN_NAMES: Record<RunFilter, string> = {
  any: s.runAny,
  "2": s.run2,
  "3": s.run3,
};
const GAMES = [
  "all",
  "word-strike",
  "gap",
  "match",
] as const satisfies readonly GameFilter[];

/** Who and which pack the Wordbook page streamed in from the server is for. */
const BookContext = createContext<{
  pack: LanguagePack;
  userId: string;
} | null>(null);

function useBook() {
  const book = useContext(BookContext);

  if (!book) {
    throw new Error(
      "A Wordbook page renders inside WordbookScreen, which gives it the pack and account.",
    );
  }

  return book;
}

/**
 * `/wordbook`: the Wordbook, under the shared top bar; BACK goes to the Study
 * area. `children` is the page the URL names, a `Book` from the server.
 */
export function WordbookScreen({ children }: { children: ReactNode }) {
  return (
    <AreaScreen screen="wordbook">
      {({ content, ...props }) =>
        content && (
          <WordbookContents {...props} pack={content}>
            {children}
          </WordbookContents>
        )
      }
    </AreaScreen>
  );
}

/**
 * The Wordbook (boards LayoutSetWordbook*): an account's word history one
 * item at a time, in MISSED and BEST tabs over one panel. A guest is asked to
 * sign in. A new account or language pack starts again on MISSED, page 1.
 */
function WordbookContents({
  pack,
  account,
  openSignIn,
  children,
}: ContentAreaProps & { children: ReactNode }) {
  const userId = account.user?.id ?? null;
  let body: ReactNode;

  if (account.pending) {
    body = <WordbookLoading />;
  } else if (!userId) {
    body = (
      <div className={w.panel}>
        <GuestPrompt onSignIn={openSignIn} />
      </div>
    );
  } else {
    body = (
      <BookContext key={`${userId}:${pack.meta.id}`} value={{ pack, userId }}>
        {children}
      </BookContext>
    );
  }

  return <main className={w.body}>{body}</main>;
}

/** The loading line; also the fallback while the page the URL names streams in. */
export function WordbookLoading() {
  return (
    <div className={w.panel}>
      <p className={w.loading}>{s.loading}</p>
    </div>
  );
}

function Message({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className={w.message}>
      <BookIcon className={w.messageIcon} />
      <h2 className={w.messageTitle}>{title}</h2>
      <p className={w.messageText}>{text}</p>
      {children && <div className={w.messageActions}>{children}</div>}
    </div>
  );
}

function GuestPrompt({ onSignIn }: { onSignIn: () => void }) {
  return (
    <Message title={s.guestTitle} text={s.guestBody}>
      <Button className={w.gold} onClick={onSignIn}>
        {strings.account.signIn}
      </Button>
    </Message>
  );
}

function Empty() {
  return (
    <Message title={s.emptyTitle} text={s.emptyBody}>
      <Link href="/play" className={w.gold}>
        {s.play}
      </Link>
    </Message>
  );
}

/**
 * The load-failed line and RETRY. When it replaces a page whose arrow had
 * focus, that arrow is gone and focus falls to the page; RETRY takes it.
 */
function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const retryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (document.activeElement === document.body) {
      retryRef.current?.focus();
    }
  }, []);

  return (
    <div className={w.message} role="alert">
      <ErrorStik />
      <p className={w.messageText}>{s.loadFailed}</p>
      <div className={w.messageActions}>
        <Button ref={retryRef} className={w.plain} onClick={onRetry}>
          {s.retry}
        </Button>
      </div>
    </div>
  );
}

/** The tiers a pack has, easiest first. */
const tiersOf = (pack: LanguagePack): number[] =>
  [...new Set([...pack.words, ...pack.grammar].map((i) => i.tier))].sort(
    (a, b) => a - b,
  );

/** Which load of a tab's whole list the filtered view belongs to. */
const listKeyOf = (tab: WordbookTab, order: WordbookOrder, attempt: number) =>
  `${tab}:${order}:${attempt}`;

/** What the search and filters read from an item: its tier and every word that names it. */
function itemFacts(
  pack: LanguagePack,
): (itemId: string) => ItemFacts | undefined {
  return (itemId) => {
    const item = findItem(pack, itemId);

    if (!item) {
      return undefined;
    }

    const words =
      item.kind === "word"
        ? [item.target, ...(item.targetAlt ?? []), ...item.base]
        : [item.target, item.base];

    return { tier: item.tier, words };
  };
}

/**
 * One account's Wordbook in one pack, the page the URL names (`wordbookHref`),
 * rendered on the server. Turning a page, a tab or the ORDER is a navigation,
 * so the router keeps pages already seen and prefetches the ones either side;
 * while a page loads, the last one stays on screen, dimmed. Each row opens to
 * show its stats; the round log behind them is only read when a row opens,
 * and kept for the visit. While the search box or a filter is set, the tab's
 * whole list is loaded once and filtered here, and the matches are paged in
 * the browser; the Anki export and practice use those matches too.
 */
export function Book({
  packId,
  query,
  book,
}: {
  packId: string | null;
  query: WordbookQuery;
  book: Wordbook | null | undefined;
}) {
  const { pack, userId } = useBook();
  const router = useRouter();
  const id = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const tiers = useMemo(() => tiersOf(pack), [pack]);
  const [loading, startLoading] = useTransition();
  // The tab and ORDER asked for show at once; `query` is what the rows were loaded for.
  const [asked, setAsked] = useOptimistic(query);
  const [openId, setOpenId] = useState<string | null>(null);
  const [details, setDetails] = useState<
    Partial<Record<string, WordbookDetail | "failed">>
  >({});
  // The tab whose export failed, so a late failure never shows on the other one.
  const [exportFailedTab, setExportFailedTab] = useState<WordbookTab | null>(
    null,
  );
  const [filters, setFilters] = useState(
    () => readMemory(pack.meta.id, query.tab, tiers).filters,
  );
  const [filterPage, setFilterPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  // The tab's whole list, with the load it came from, while filtering.
  const [everything, setEverything] = useState<{
    key: string;
    entries: WordbookEntry[];
  } | null>(null);
  const [everythingFailedKey, setEverythingFailedKey] = useState<string | null>(
    null,
  );
  // Each tab keeps its own search and filters in this browser. They follow
  // the tab on screen however it changed: a tab, Back or Forward, a new pack.
  const [filtersTab, setFiltersTab] = useState(asked.tab);

  if (filtersTab !== asked.tab) {
    setFiltersTab(asked.tab);
    setFilters(readMemory(pack.meta.id, asked.tab, tiers).filters);
    setFilterPage(1);
    setOpenId(null);
    setExportFailedTab(null);
  }

  const filtering = isFiltering(filters);
  const hrefOf = (q: WordbookQuery) => wordbookHref(pack.meta.id, q);

  // A URL without this pack (first visit, or the language changed) opens on
  // MISSED, page 1, in the ORDER this browser remembers.
  const wrongPack = packId !== pack.meta.id;
  const openMissed = useEffectEvent(() =>
    router.replace(
      hrefOf({
        tab: "missed",
        order: readMemory(pack.meta.id, "missed", tiers).order,
        page: 1,
      }),
    ),
  );

  useEffect(() => {
    if (wrongPack) {
      openMissed();
    }
  }, [wrongPack, pack.meta.id]);

  useEffect(() => {
    if (!filtering || wrongPack) {
      return;
    }

    let live = true;
    const key = listKeyOf(query.tab, query.order, attempt);
    const load = async () => {
      try {
        const entries = await loadWordbookList(
          pack.meta.id,
          query.tab,
          query.order,
        );

        if (!live) {
          return;
        }

        if (entries) {
          setEverything({ key, entries });
        } else {
          setEverythingFailedKey(key);
        }
      } catch {
        if (live) {
          setEverythingFailedKey(key);
        }
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [pack.meta.id, wrongPack, query.tab, query.order, attempt, filtering]);

  // Once a page is on screen, the router fetches the pages either side of it.
  const pageCount = book?.pageCount ?? 0;
  const page = book?.page ?? 0;
  const prefetchPage = useEffectEvent((at: number) =>
    router.prefetch(hrefOf({ ...query, page: at })),
  );

  useEffect(() => {
    for (const at of neighbourPages(page, pageCount)) {
      prefetchPage(at);
    }
  }, [page, pageCount, query.tab, query.order]);

  const listKey = listKeyOf(query.tab, query.order, attempt);
  // The whole list for these filters, once it has arrived; null while it loads or when not filtering.
  const factsOf = useMemo(() => itemFacts(pack), [pack]);
  const filtered =
    filtering && everything?.key === listKey
      ? filterEntries(everything.entries, filters, factsOf)
      : null;
  const matchPage =
    filtered && pageWindow(filterPage, filtered.length, WORDBOOK.pageSize);
  const everythingFailed = filtering && everythingFailedKey === listKey;
  // What the export and practice are cut to: null when not filtering, "loading"
  // until the matches arrive. The filters follow the tab and ORDER asked for,
  // the rows the ones loaded, so nothing is matched while those differ.
  const turning =
    asked.tab !== query.tab || (filtering && asked.order !== query.order);
  const matches = turning
    ? "loading"
    : filtering
      ? (filtered ?? "loading")
      : null;
  const retry = () => {
    setAttempt((n) => n + 1);
    router.refresh();
  };

  const ask = (next: WordbookQuery) => {
    if (next.page === 1) {
      setFilterPage(1);
    }

    setOpenId(null);
    startLoading(() => {
      setAsked(next);
      router.push(hrefOf(next), { scroll: false });
    });
  };

  // Hovering or focusing a tab or the ORDER select fetches what it leads to.
  const prefetchTab = (tab: WordbookTab) =>
    router.prefetch(
      hrefOf({
        tab,
        order: readMemory(pack.meta.id, tab, tiers).order,
        page: 1,
      }),
    );
  const prefetchOrders = () => {
    for (const order of ORDERS) {
      if (order !== query.order) {
        router.prefetch(hrefOf({ ...query, order, page: 1 }));
      }
    }
  };

  // Each tab opens in the ORDER this browser remembers for it; its filters follow (above).
  const pick = (tab: WordbookTab) =>
    ask({ tab, order: readMemory(pack.meta.id, tab, tiers).order, page: 1 });

  const refine = (next: WordbookFilters) => {
    setFilters(next);
    setFilterPage(1);
    setOpenId(null);
  };

  const remember = (next: WordbookFilters, order: WordbookOrder) => {
    refine(next);
    writeMemory(pack.meta.id, asked.tab, { filters: next, order });
  };

  const reorder = (order: WordbookOrder) => {
    ask({ ...asked, order, page: 1 });
    writeMemory(pack.meta.id, asked.tab, { filters, order });
  };

  // CLEAR FILTERS forgets the tab's search, filters and ORDER, back to the plain list.
  const clear = () => {
    ask({ ...asked, order: NO_MEMORY.order, page: 1 });
    refine(NO_MEMORY.filters);
    writeMemory(pack.meta.id, asked.tab, null);
  };

  const turn = (to: number) => {
    if (loading || !book || to < 1) {
      return;
    }

    if (matchPage) {
      if (to > matchPage.pageCount) {
        return;
      }

      setFilterPage(to);
      setOpenId(null);
    } else {
      if (to > book.pageCount) {
        return;
      }

      ask({ ...query, page: to });
    }

    const list = listRef.current;

    if (list && list.getBoundingClientRect().top < 0) {
      list.scrollIntoView({ block: "start" });
    }
  };

  const toggle = (itemId: string) => {
    if (openId === itemId) {
      setOpenId(null);

      return;
    }

    setOpenId(itemId);

    if (details[itemId] && details[itemId] !== "failed") {
      return;
    }

    void loadDetail(itemId);
  };

  const loadDetail = async (itemId: string) => {
    let detail: WordbookDetail | "failed";

    try {
      detail = (await loadWordbookItem(pack.meta.id, itemId)) ?? "failed";
    } catch {
      detail = "failed";
    }

    setDetails((all) => ({ ...all, [itemId]: detail }));
  };

  if (wrongPack || book === undefined) {
    return <WordbookLoading />;
  }

  if (!book) {
    return (
      <div className={w.panel}>
        <LoadFailed onRetry={retry} />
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

  // Matches, a page of them, while filtering; otherwise the page the server sent.
  const waiting = loading || (filtering && !filtered);
  const shownEntries =
    filtered && matchPage
      ? filtered.slice(matchPage.offset, matchPage.offset + WORDBOOK.pageSize)
      : book.entries;
  const pageNumber = matchPage?.page ?? book.page;
  const pagerCount = matchPage?.pageCount ?? book.pageCount;

  let contents: ReactNode;

  if (everythingFailed) {
    contents = (
      <>
        <Filters
          tiers={tiers}
          tab={asked.tab}
          filters={filters}
          onChange={(f) => remember(f, asked.order)}
        />
        <LoadFailed onRetry={retry} />
      </>
    );
  } else if (query.tab === "missed" && book.missedCount === 0) {
    contents = <Message title={s.noMissesTitle} text={s.noMissesBody} />;
  } else if (query.tab === "best" && book.bestCount === 0) {
    contents = (
      <Message
        title={s.noBestTitle}
        text={fill(s.noBestBody, { n: WORDBOOK.bestMinAnswers })}
      />
    );
  } else {
    contents = (
      <>
        {query.tab === "missed" && (
          <PracticeMissed
            pack={pack}
            userId={userId}
            only={
              matches === "loading" || !matches
                ? matches
                : matches.map((e) => e.itemId)
            }
          />
        )}
        {query.tab === "best" && (
          <p className={w.intro}>
            {fill(s.bestIntro, { n: WORDBOOK.bestMinAnswers })}
          </p>
        )}
        <div className={w.tools}>
          {query.tab === "missed" && book.missedCount > 1 && (
            <label className={w.order}>
              <span className={w.orderLabel}>{s.order}</span>
              <select
                className={w.orderSelect}
                value={asked.order}
                onPointerEnter={prefetchOrders}
                onFocus={prefetchOrders}
                onChange={(e) => reorder(pickOrder(e.target.value))}
              >
                {ORDERS.map((o) => (
                  <option key={o} value={o}>
                    {ORDER_NAMES[o]}
                  </option>
                ))}
              </select>
            </label>
          )}
          {/* Keyed by tab, so one tab's export in progress doesn't busy the other's button. */}
          <AnkiExportButton
            key={query.tab}
            pack={pack}
            tab={query.tab}
            order={asked.order}
            filtered={matches}
            onFail={(failed) => setExportFailedTab(failed ? query.tab : null)}
          />
        </div>
        {exportFailedTab === query.tab && (
          <p className={`${w.intro} ${w.exportError}`} role="alert">
            {s.ankiExportError}
          </p>
        )}
        <Filters
          tiers={tiers}
          tab={asked.tab}
          filters={filters}
          onChange={(f) => remember(f, asked.order)}
        />
        {filtered?.length === 0 ? (
          <Message title={s.noMatchesTitle} text={s.noMatchesBody}>
            <Button className={w.plain} onClick={clear}>
              {s.clearFilters}
            </Button>
          </Message>
        ) : (
          <ol
            ref={listRef}
            className={`${w.list} ${waiting ? w.busy : ""}`}
            aria-busy={waiting}
          >
            {shownEntries.map((e) => (
              <Row
                key={e.itemId}
                id={`${id}-${e.itemId}`}
                pack={pack}
                entry={e}
                tab={query.tab}
                order={query.order}
                game={filters.game}
                open={openId === e.itemId}
                detail={details[e.itemId]}
                onToggle={() => toggle(e.itemId)}
              />
            ))}
          </ol>
        )}
        {pagerCount > 1 && (
          <Pager
            page={pageNumber}
            pageCount={pagerCount}
            busy={waiting}
            onTurn={turn}
          />
        )}
      </>
    );
  }

  return (
    <Tabs tabs={TABS} value={asked.tab} onValueChange={pick} className={w.book}>
      <TabList label={s.tabsLabel} className={w.tabs}>
        {TABS.map((t) => (
          <Tab
            key={t}
            value={t}
            className={w.tab}
            onPointerEnter={() => prefetchTab(t)}
            onFocus={() => prefetchTab(t)}
          >
            {t === "missed" ? s.missed : s.best}
            <span className={w.tabCount}>
              {filtered && t === query.tab
                ? fill(s.filteredCount, {
                    n: filtered.length,
                    total: t === "missed" ? book.missedCount : book.bestCount,
                  })
                : t === "missed"
                  ? book.missedCount
                  : book.bestCount}
            </span>
          </Tab>
        ))}
      </TabList>

      <TabPanel value={asked.tab} className={w.panel}>
        {contents}
      </TabPanel>
    </Tabs>
  );
}

/** The chip text for a Game filter other than ALL. */
const GAME_CHIPS = {
  "word-strike": s.chipWordStrike,
  gap: s.chipGap,
  match: s.chipMatch,
} as const;

/** The difficulty a tier is shown as, named as the duel setup names it: the one whose top tier it is. */
const TIER_NAMES: Partial<Record<number, string>> = Object.fromEntries(
  DIFFICULTIES.map((d) => [MAX_TIER[d], strings.difficulty.names[d]]),
);

/**
 * The search box (named by an aria label) and a FILTER button above a tab's
 * list. The button opens a panel of labelled Game, Difficulty and (MISSED
 * only) When and Run toggles (the Difficulty toggles list the tiers the pack has) and
 * shows how many are on;
 * each one on also shows as a small chip under the row, with a × to remove it.
 */
function Filters({
  tiers,
  tab,
  filters,
  onChange,
}: {
  tiers: number[];
  tab: WordbookTab;
  filters: WordbookFilters;
  onChange: (next: WordbookFilters) => void;
}) {
  const gameName = (g: GameFilter) =>
    g === "all" ? s.filterAll : strings.modes[GAME_MINIGAME[g]].toUpperCase();
  const tierName = (n: number) => TIER_NAMES[n] ?? String(n);
  const filterButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const chipList = useRef<HTMLUListElement>(null);
  // The × that removes a chip is gone afterwards, so focus moves on first: to
  // the other chip's ×, or to FILTER when it was the last one.
  const removeChip = (clicked: HTMLButtonElement, next: WordbookFilters) => {
    const other = [
      ...(chipList.current?.querySelectorAll("button") ?? []),
    ].find((b) => b !== clicked);

    (other ?? filterButton.current)?.focus();
    onChange(next);
  };
  const tierOptions = ["all", ...tiers.map(String)];
  const chips = [
    ...(filters.game === "all"
      ? []
      : [
          {
            key: "game",
            text: GAME_CHIPS[filters.game],
            clear: { ...filters, game: "all" as const },
          },
        ]),
    ...(filters.tier === "all"
      ? []
      : [
          {
            key: "tier",
            text: tierName(filters.tier),
            clear: { ...filters, tier: "all" as const },
          },
        ]),
    ...(filters.when === "all"
      ? []
      : [
          {
            key: "when",
            text: WHEN_NAMES[filters.when],
            clear: { ...filters, when: "all" as const },
          },
        ]),
    ...(filters.run === "any"
      ? []
      : [
          {
            key: "run",
            text: fill(s.chipRun, { n: RUN_NAMES[filters.run] }),
            clear: { ...filters, run: "any" as const },
          },
        ]),
  ];

  return (
    <div className={w.filters}>
      <div className={w.filterRow}>
        <input
          type="search"
          className={w.search}
          aria-label={s.search}
          autoComplete="off"
          spellCheck={false}
          value={filters.text}
          onChange={(e) => onChange({ ...filters, text: e.target.value })}
        />
        <Button
          ref={filterButton}
          className={w.plain}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {chips.length > 0
            ? fill(s.filterCount, { n: chips.length })
            : s.filterButton}
        </Button>
      </div>
      {open && (
        <Dialog
          title={s.filtersTitle}
          closeLabel={strings.title.close}
          onClose={() => setOpen(false)}
          className={w.filterDialog}
        >
          <span className={w.filterLabel} aria-hidden="true">
            {s.gameFilter.toUpperCase()}
          </span>
          <ToggleGroup
            label={s.gameFilter}
            className={w.filterToggles}
            orientation="vertical"
            options={GAMES}
            value={filters.game}
            onValueChange={(game) => onChange({ ...filters, game })}
            renderOption={gameName}
          />
          <span className={w.filterLabel} aria-hidden="true">
            {s.difficultyFilter.toUpperCase()}
          </span>
          <ToggleGroup
            label={s.difficultyFilter}
            className={w.filterToggles}
            orientation="vertical"
            options={tierOptions}
            value={String(filters.tier)}
            onValueChange={(v) =>
              onChange({
                ...filters,
                tier: tiers.find((n) => String(n) === v) ?? "all",
              })
            }
            renderOption={(v) =>
              v === "all" ? s.filterAll : tierName(Number(v))
            }
          />
          {tab === "missed" && (
            <>
              <span className={w.filterLabel} aria-hidden="true">
                {s.whenFilter.toUpperCase()}
              </span>
              <ToggleGroup
                label={s.whenFilter}
                className={w.filterToggles}
                orientation="vertical"
                options={WHENS}
                value={filters.when}
                onValueChange={(when) => onChange({ ...filters, when })}
                renderOption={(v) => WHEN_NAMES[v]}
              />
              <span className={w.filterLabel} aria-hidden="true">
                {s.runFilter.toUpperCase()}
              </span>
              <ToggleGroup
                label={s.runFilter}
                className={w.filterToggles}
                orientation="vertical"
                options={RUNS}
                value={filters.run}
                onValueChange={(run) => onChange({ ...filters, run })}
                renderOption={(v) => RUN_NAMES[v]}
              />
            </>
          )}
        </Dialog>
      )}
      {chips.length > 0 && (
        <ul ref={chipList} className={w.chips}>
          {chips.map((c) => (
            <li key={c.key} className={w.chip}>
              {c.text}
              <Button
                className={w.chipX}
                aria-label={fill(s.removeFilter, { filter: c.text })}
                onClick={(e) => removeChip(e.currentTarget, c.clear)}
              >
                ×
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * The page row under a tab's list: `<`, the page as "2 / 7", and `>`, named
 * by aria labels only. At either end its button is aria-disabled rather than
 * disabled, so keyboard focus stays on it; while a page loads, taps are
 * ignored.
 */
function Pager({
  page,
  pageCount,
  busy,
  onTurn,
}: {
  page: number;
  pageCount: number;
  busy: boolean;
  onTurn: (page: number) => void;
}) {
  return (
    <div className={`${w.pager} ${busy ? w.pagerBusy : ""}`}>
      <Button
        className={`${w.plain} ${w.pageButton}`}
        aria-label={s.previousPage}
        aria-disabled={page === 1}
        onClick={() => onTurn(page - 1)}
      >
        {s.previous}
      </Button>
      {/* A status, so the new page is read out when it arrives while focus stays on the arrow. */}
      <span
        className={w.pageNumber}
        role="status"
        aria-label={fill(s.pageAria, { page, count: pageCount })}
      >
        <span aria-hidden="true">
          {fill(s.pageNumber, { page, count: pageCount })}
        </span>
        <span className={styles.srOnly}>
          {fill(s.pageAria, { page, count: pageCount })}
        </span>
      </span>
      <Button
        className={`${w.plain} ${w.pageButton}`}
        aria-label={s.nextPage}
        aria-disabled={page === pageCount}
        onClick={() => onTurn(page + 1)}
      >
        {s.next}
      </Button>
    </div>
  );
}

/**
 * EXPORT TO ANKI: builds the `.apkg` of a tab's items, in its current order,
 * in the browser: the whole list, or just the matches while the Wordbook is
 * filtered (`filtered`: null when it isn't, "loading" until the matches
 * arrive). No matches disables it. The whole list (when not filtered) and the
 * deck writer load only on tap; while they load and the deck is built the
 * button reads EXPORTING… and ignores taps, holding the idle label's width so
 * the row doesn't jump. It is aria-disabled rather than disabled so keyboard
 * focus stays on it.
 */
function AnkiExportButton({
  pack,
  tab,
  order,
  filtered,
  onFail,
}: {
  pack: LanguagePack;
  tab: WordbookTab;
  order: WordbookOrder;
  filtered: WordbookEntry[] | "loading" | null;
  onFail: (failed: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);

  const exportDeck = async () => {
    if (busy || filtered === "loading") {
      return;
    }

    setBusy(true);
    onFail(false);

    try {
      const [entries, { exportAnkiDeck }] = await Promise.all([
        filtered ?? loadWordbookList(pack.meta.id, tab, order),
        import("@/lib/ankiDownload"),
      ]);

      if (!entries) {
        throw new Error("The Wordbook list didn't load for the Anki export.");
      }

      await exportAnkiDeck(pack, entries, tab, new Date());
    } catch (error) {
      // warn, not error: the player already sees the error line, and Next's dev overlay counts console.error as an Issue.
      console.warn(error);
      onFail(true);
    } finally {
      setBusy(false);
    }
  };

  const none = Array.isArray(filtered) && filtered.length === 0;

  return (
    <Button
      className={`${w.plain} ${w.export}`}
      onClick={() => void exportDeck()}
      aria-disabled={busy || filtered === "loading"}
      disabled={none}
      aria-label={none ? s.ankiExportNone : undefined}
      aria-busy={busy}
    >
      {/* Both labels share one grid cell, so the button keeps the wider one's width. */}
      <span className={busy ? w.exportHidden : undefined}>{s.ankiExport}</span>
      <span className={busy ? undefined : w.exportHidden}>
        {s.ankiExporting}
      </span>
    </Button>
  );
}

function whenText(d: Date | null): string {
  if (!d) {
    return s.none;
  }

  const n = daysSince(d);

  return n === 0
    ? strings.dates.today
    : n === 1
      ? strings.dates.yesterday
      : fill(strings.dates.daysAgo, { n });
}

const secondsText = (ms: number | null) =>
  ms == null ? s.none : fill(s.seconds, { n: (ms / 1000).toFixed(1) });
const missesText = (n: number) => (n === 1 ? s.oneMiss : fill(s.misses, { n }));
const percent = (right: number, total: number) =>
  Math.round((100 * right) / Math.max(total, 1));

function Row({
  id,
  pack,
  entry,
  tab,
  order,
  game,
  open,
  detail,
  onToggle,
}: {
  id: string;
  pack: LanguagePack;
  entry: WordbookEntry;
  tab: WordbookTab;
  order: WordbookOrder;
  /** The Game filter, so the opened row's run is the one RUN filtered by. */
  game: GameFilter;
  open: boolean;
  detail: WordbookDetail | "failed" | undefined;
  onToggle: () => void;
}) {
  const item = findItem(pack, entry.itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;
  const baseWord = item.kind === "word" ? item.base[0] : item.base;
  const total = entry.right + entry.misses;

  let main: string;
  let sub: string;
  let mainClass = "";

  if (tab === "best") {
    main = fill(s.percent, { n: percent(entry.right, total) });
    sub = fill(s.rightOf, { right: entry.right, total });
    mainClass = w.good;
  } else if (order === "most") {
    main = missesText(entry.misses);
    sub = fill(s.lastWhen, { when: whenText(entry.lastMissedAt) });
    mainClass = w.bad;
  } else if (order === "slowest") {
    main = secondsText(entry.averageMs);
    sub = s.averageShort;
    mainClass = w.bad;
  } else if (order === "tooSlow") {
    main = fill(s.tooSlowCount, { n: entry.timeouts });
    sub = fill(s.lastWhen, { when: whenText(entry.lastMissedAt) });
    mainClass = w.bad;
  } else {
    main = whenText(entry.lastMissedAt);
    sub = missesText(entry.misses);
  }

  return (
    <li className={`${w.row} ${open ? w.rowOpen : ""}`}>
      <Button
        className={w.head}
        aria-expanded={open}
        aria-controls={`${id}-details`}
        onClick={onToggle}
      >
        <span className={w.words}>
          <LangSpan t={langText(target, item.target)} className={w.target} />
          <LangSpan t={langText(base, baseWord)} className={w.base} />
        </span>
        <span className={w.meta}>
          <span className={`${w.metaMain} ${mainClass}`}>{main}</span>
          <span className={w.metaSub}>{sub}</span>
        </span>
        <span className={w.chevron} aria-hidden="true">
          <svg viewBox="0 0 7 4" shapeRendering="crispEdges">
            <path
              fill="currentColor"
              d="M0 0h1v1h-1zM6 0h1v1h-1zM1 1h1v1h-1zM5 1h1v1h-1zM2 2h1v1h-1zM4 2h1v1h-1zM3 3h1v1h-1z"
            />
          </svg>
        </span>
      </Button>
      {open && (
        <Details
          id={`${id}-details`}
          pack={pack}
          entry={entry}
          game={game}
          detail={detail}
        />
      )}
    </li>
  );
}

function Details({
  id,
  pack,
  entry,
  game,
  detail,
}: {
  id: string;
  pack: LanguagePack;
  entry: WordbookEntry;
  game: GameFilter;
  detail: WordbookDetail | "failed" | undefined;
}) {
  const { target, base } = pack.meta;
  const languageOf = (kind: PromptKind) =>
    kind === "toBase" || kind === "matchToBase" ? base : target;
  const ready = detail && detail !== "failed" ? detail : null;
  const loading = detail === undefined;
  // Placeholder for a value the round log hasn't returned yet: the same height
  // as the real value, so nothing shifts when it lands.
  const pending: ReactNode = loading ? (
    <>
      <span className={w.skeleton} aria-hidden="true" />
      <span className={styles.srOnly}>{s.loading}</span>
    </>
  ) : (
    s.none
  );

  // Item stats already say whether wrong answers exist, so their section can
  // hold its place while loading instead of popping in afterwards.
  const wrongs = entry.kinds.reduce((n, k) => n + k.wrong, 0);
  const placeholderChips = loading ? Math.min(wrongs, 3) : 0;

  const stats: { label: string; value: ReactNode }[] = [
    { label: s.missedInARow, value: String(longestRun(entry.kinds, game)) },
    {
      label: s.rightInARow,
      value: ready ? String(ready.rightInARow) : pending,
    },
    { label: s.tooSlow, value: String(entry.timeouts) },
    {
      label: s.averageAnswer,
      value: ready ? secondsText(ready.averageMs) : pending,
    },
    { label: s.firstSeen, value: dateText(entry.firstSeenAt) },
  ];

  return (
    <div className={w.drawer}>
      <div id={id} className={w.details} aria-busy={loading}>
        <section className={w.section}>
          <h3 className={w.sectionLabel}>{s.byPrompt}</h3>
          <ul className={w.kinds}>
            {entry.kinds.map((k) => {
              const total = k.right + k.wrong + k.timeouts;
              const pct = percent(k.right, total);
              const filled = Math.round(
                (METER_SQUARES * k.right) / Math.max(total, 1),
              );

              return (
                <li key={k.kind} className={w.kind}>
                  <span className={w.kindName}>
                    {fill(s.promptKinds[k.kind], {
                      language: languageOf(k.kind).name,
                    })}
                  </span>
                  <span
                    className={w.meter}
                    role="img"
                    aria-label={fill(s.meterAria, { n: pct })}
                  >
                    {Array.from({ length: METER_SQUARES }, (_, i) => (
                      <span
                        key={i}
                        className={i < filled ? w.meterOn : w.meterOff}
                      />
                    ))}
                  </span>
                  <span className={w.kindCount}>
                    {fill(s.rightOf, { right: k.right, total })}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <dl className={w.stats}>
          {stats.map((st) => (
            <div key={st.label} className={w.stat}>
              <dt className={w.statLabel}>{st.label}</dt>
              <dd className={w.statValue}>{st.value}</dd>
            </div>
          ))}
        </dl>

        {ready && ready.wrongAnswers.length > 0 && (
          <section className={w.section}>
            <h3 className={w.sectionLabel}>{s.wrongAnswers}</h3>
            <ul className={w.givens}>
              {ready.wrongAnswers.map((g) => (
                <li key={`${g.kind}:${g.given}`} className={w.given}>
                  <del>
                    <LangSpan
                      t={langText(languageOf(g.kind), g.given)}
                      className={w.givenText}
                    />
                  </del>
                  {g.count > 1 && (
                    <span
                      className={w.givenCount}
                      aria-label={fill(s.timesAria, { n: g.count })}
                    >
                      {fill(s.times, { n: g.count })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {placeholderChips > 0 && (
          <section className={w.section} aria-hidden="true">
            <h3 className={w.sectionLabel}>{s.wrongAnswers}</h3>
            <ul className={w.givens}>
              {Array.from({ length: placeholderChips }, (_, i) => (
                <li key={i} className={w.given}>
                  <span className={`${w.givenText} ${w.skeletonChip}`} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
