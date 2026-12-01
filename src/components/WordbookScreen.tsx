"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { DIFFICULTIES, MAX_TIER, WORDBOOK } from "@/config/game";
import { langText, type PromptKind } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import { dateText, daysSince } from "@/lib/dates";
import { whenSent } from "@/lib/history";
import { pageWindow } from "@/lib/paging";
import {
  filterEntries,
  isFiltering,
  ORDERS,
  WHENS,
  type GameFilter,
  type ItemFacts,
  type WhenFilter,
  type WordbookFilters,
  type WordbookOrder,
} from "@/lib/wordbookFilter";
import { NO_MEMORY, readMemory, writeMemory } from "@/lib/wordbookMemory";
import {
  detailCache,
  detailKeyOf,
  listCache,
  listCacheKeyOf,
  cancelWordbookPrefetches,
  pageCache,
  pageKeyOf,
  scopeOf,
} from "@/lib/wordbookCache";
import { findItem } from "@/packs";
import type { LanguagePack } from "@/packs/types";
import {
  loadMissedForExport,
  loadWordbook,
  loadWordbookList,
  loadWordbookItem,
  type Wordbook,
  type WordbookDetail,
  type WordbookEntry,
  type WordbookQuery,
  type WordbookTab,
} from "@/server/wordbook";
import { AreaScreen } from "./AreaScreen";
import type { ContentAreaProps } from "./MenuScreen";
import { BookIcon } from "./BookIcon";
import styles from "./game.module.css";
import { LangSpan } from "./LangSpan";
import { PracticeMissed } from "./PracticeMissed";
import { Button } from "./ui/Button";
import { Popover } from "./ui/Popover";
import { Tab, TabList, TabPanel, Tabs } from "./ui/Tabs";
import { ToggleGroup } from "./ui/ToggleGroup";
import w from "./wordbook.module.css";

const TABS = ["missed", "best"] as const satisfies readonly WordbookTab[];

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
const pickOrder = (v: string): WordbookOrder => ORDERS.find((o) => o === v) ?? "newest";
const WHEN_NAMES: Record<WhenFilter, string> = { all: s.filterAll, "7": s.when7, "30": s.when30 };
const GAMES = ["all", "word-strike", "gap"] as const satisfies readonly GameFilter[];

/** `/wordbook`: the Wordbook, under the shared top bar; BACK goes to the Study area. */
export function WordbookScreen() {
  return <AreaScreen screen="wordbook">{({ content, ...props }) => content && <WordbookContents {...props} pack={content} />}</AreaScreen>;
}

/**
 * The Wordbook (boards LayoutSetWordbook*): an account's word history one
 * item at a time, in MISSED and BEST tabs over one panel. A guest is asked to
 * sign in. A new account or language pack starts again on MISSED, page 1.
 */
function WordbookContents({ pack, account, openSignIn }: ContentAreaProps) {
  const userId = account.user?.id ?? null;
  let body: ReactNode;
  if (account.pending) body = <Loading />;
  else if (!userId) body = <div className={w.panel}><GuestPrompt onSignIn={openSignIn} /></div>;
  else body = <Book key={`${userId}:${pack.meta.id}`} pack={pack} userId={userId} />;
  return <main className={w.body}>{body}</main>;
}

function Loading() {
  return (
    <div className={w.panel}>
      <p className={w.loading}>{s.loading}</p>
    </div>
  );
}

function Message({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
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
    if (document.activeElement === document.body) retryRef.current?.focus();
  }, []);
  return (
    <div className={w.message} role="alert">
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
  [...new Set([...pack.words, ...pack.grammar].map((i) => i.tier))].sort((a, b) => a - b);

/** Which load of a tab's whole list the filtered view belongs to. */
const listKeyOf = (tab: WordbookTab, order: WordbookOrder, attempt: number) => `${tab}:${order}:${attempt}`;

/** What the search and filters read from an item: its tier and every word that names it. */
function itemFacts(pack: LanguagePack): (itemId: string) => ItemFacts | undefined {
  return (itemId) => {
    const item = findItem(pack, itemId);
    if (!item) return undefined;
    const words =
      item.kind === "word" ? [item.target, ...(item.targetAlt ?? []), ...item.base] : [item.target, item.base];
    return { tier: item.tier, words };
  };
}

/** Which load a page belongs to; a retry is a new load of the same page. */
const loadKey = (q: WordbookQuery, attempt: number) => `${q.tab}:${q.order}:${q.page}:${attempt}`;

/**
 * One account's Wordbook in one pack, a page at a time, each page loaded from
 * the server. While the next page loads, the last one stays on screen,
 * dimmed. Each row opens to show its stats; the round log behind them is only
 * read when a row opens, and kept for the visit. While the search box or a
 * filter is set, the tab's whole list is loaded once and filtered here, and
 * the matches are paged in the browser; the Anki export and practice never
 * read the filtered list.
 */
function Book({ pack, userId }: { pack: LanguagePack; userId: string }) {
  const packId = pack.meta.id;
  const id = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const tiers = useMemo(() => tiersOf(pack), [pack]);
  // The Book opens on MISSED with what this browser remembers for it.
  const [remembered] = useState(() => readMemory(packId, "missed", tiers));
  const [query, setQuery] = useState<WordbookQuery>({ tab: "missed", order: remembered.order, page: 1 });
  const [attempt, setAttempt] = useState(0);
  // The last page that arrived, with the query that asked for it; a page past
  // the end comes back as the last page, so its `page` can differ.
  const [shown, setShown] = useState<{ key: string; query: WordbookQuery; book: Wordbook } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, WordbookDetail | "failed">>({});
  const [exportFailed, setExportFailed] = useState(false);
  const [filters, setFilters] = useState(remembered.filters);
  const [filterPage, setFilterPage] = useState(1);
  // The tab's whole list, with the load it came from, while filtering.
  const [everything, setEverything] = useState<{ key: string; entries: WordbookEntry[] } | null>(null);
  const [everythingFailedKey, setEverythingFailedKey] = useState<string | null>(null);
  const filtering = isFiltering(filters);

  // Cached pages and lists are keyed by account and pack too, and a duel sent
  // clears them; each read waits for a duel still on its way.
  const scope = scopeOf(userId, packId);
  const fetchPage = (q: WordbookQuery) => () => whenSent().then(() => loadWordbook(packId, q));
  const fetchList = (tab: WordbookTab, order: WordbookOrder) => () =>
    whenSent().then(() => loadWordbookList(packId, tab, order));
  const pageKey = pageKeyOf(scope, query);
  const listCacheKey = listCacheKeyOf(scope, query.tab, query.order);
  // A page or list seen before shows at once, with no load.
  const cachedBook = pageCache.peek(pageKey);
  const cachedList = listCache.peek(listCacheKey);

  useEffect(() => {
    if (pageCache.peek(pageKey)) return;
    let live = true;
    const key = loadKey(query, attempt);
    pageCache.load(pageKey, fetchPage(query)).then(
      (book) => {
        if (!live) return;
        if (book) setShown({ key, query, book });
        else setFailedKey(key);
      },
      () => {
        if (live) setFailedKey(key);
      },
    );
    return () => {
      live = false;
    };
    // The page is named by `pageKey` (account, pack and query), which `fetchPage` closes over; a new `fetchPage` each render must not refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey, attempt]);

  useEffect(() => {
    if (!filtering || listCache.peek(listCacheKey)) return;
    let live = true;
    const key = listKeyOf(query.tab, query.order, attempt);
    listCache.load(listCacheKey, fetchList(query.tab, query.order)).then(
      (entries) => {
        if (!live) return;
        if (entries) setEverything({ key, entries });
        else setEverythingFailedKey(key);
      },
      () => {
        if (live) setEverythingFailedKey(key);
      },
    );
    return () => {
      live = false;
    };
    // The list is named by `listCacheKey` (account, pack, tab and order), which `fetchList` and `query` close over; a new `fetchList` each render must not refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listCacheKey, attempt, filtering]);

  const key = loadKey(query, attempt);
  const listKey = listKeyOf(query.tab, query.order, attempt);
  // A cached page or list goes on screen at once, in this render: `shown` and
  // `everything` always hold the last one on screen, cached or fetched.
  if (cachedBook && (shown?.key !== key || shown.book !== cachedBook)) setShown({ key, query, book: cachedBook });
  if (cachedList && (everything?.key !== listKey || everything.entries !== cachedList)) setEverything({ key: listKey, entries: cachedList });
  // The whole list for these filters, once it has arrived; null while it loads or when not filtering.
  const factsOf = useMemo(() => itemFacts(pack), [pack]);
  const filtered =
    filtering && everything?.key === listKey ? filterEntries(everything.entries, filters, factsOf) : null;
  const matchPage = filtered && pageWindow(filterPage, filtered.length, WORDBOOK.pageSize);
  const everythingFailed = filtering && everythingFailedKey === listKey;
  const failed = failedKey === key;
  const busy = !failed && shown?.key !== key;
  const retry = () => setAttempt((n) => n + 1);

  // Fill the cache in the background (never ahead of a click): a page, and the
  // tab's whole list when its remembered filters need it.
  const prefetchView = (tab: WordbookTab, order: WordbookOrder, withList: boolean) => {
    const q = { tab, order, page: 1 };
    pageCache.prefetch(pageKeyOf(scope, q), fetchPage(q));
    if (withList) listCache.prefetch(listCacheKeyOf(scope, tab, order), fetchList(tab, order));
  };
  const prefetchTab = (tab: WordbookTab) => {
    const memory = readMemory(packId, tab, tiers);
    prefetchView(tab, memory.order, isFiltering(memory.filters));
  };
  const prefetchOrders = () => {
    // Pages only: a whole list is a heavy read that a click could end up waiting behind.
    for (const o of ORDERS) if (o !== query.order) prefetchView(query.tab, o, false);
  };
  const prefetchPageAt = (page: number) => {
    if (matchPage || !shown || page < 1 || page > shown.book.pageCount) return;
    const q = { ...query, page };
    pageCache.prefetch(pageKeyOf(scope, q), fetchPage(q));
  };

  // Once a page is on screen and things are quiet, the pages either side of it.
  const settled = !busy && shown ? shown : null;
  useEffect(() => {
    if (!settled || filtering) return;
    const { page, pageCount } = settled.book;
    for (const at of [page + 1, page - 1]) {
      if (at < 1 || at > pageCount) continue;
      const q = { ...settled.query, page: at };
      pageCache.prefetch(pageKeyOf(scope, q), fetchPage(q));
    }
    // Runs once per page that settles (`settled.book`); `scope` and the query it reads only change together with it, and `fetchPage` is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled?.book, filtering]);

  // Leaving the Wordbook drops prefetches still waiting; what is cached stays.
  useEffect(() => cancelWordbookPrefetches, []);

  const ask = (next: WordbookQuery) => {
    if (next.page === 1) setFilterPage(1);
    setQuery(next);
    setOpenId(null);
  };

  // Each tab keeps its own search, filters and ORDER in this browser.
  const pick = (tab: WordbookTab) => {
    const memory = readMemory(packId, tab, tiers);
    ask({ tab, order: memory.order, page: 1 });
    setExportFailed(false);
    refine(memory.filters);
  };

  const refine = (next: WordbookFilters) => {
    setFilters(next);
    setFilterPage(1);
    setOpenId(null);
  };

  const remember = (next: WordbookFilters, order: WordbookOrder) => {
    refine(next);
    writeMemory(packId, query.tab, { filters: next, order });
  };

  const reorder = (order: WordbookOrder) => {
    ask({ ...query, order, page: 1 });
    writeMemory(packId, query.tab, { filters, order });
  };

  // CLEAR FILTERS forgets the tab's search, filters and ORDER, back to the plain list.
  const clear = () => {
    ask({ ...query, order: NO_MEMORY.order, page: 1 });
    refine(NO_MEMORY.filters);
    writeMemory(packId, query.tab, null);
  };

  const turn = (page: number) => {
    if (busy || !shown || page < 1) return;
    if (matchPage) {
      if (page > matchPage.pageCount) return;
      setFilterPage(page);
      setOpenId(null);
    } else {
      if (page > shown.book.pageCount) return;
      ask({ ...query, page });
    }
    const list = listRef.current;
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: "start" });
  };

  const toggle = (itemId: string) => {
    if (openId === itemId) {
      setOpenId(null);
      return;
    }
    setOpenId(itemId);
    const detailKey = detailKeyOf(scope, itemId);
    if (detailCache.peek(detailKey)) return;
    detailCache.load(detailKey, () => whenSent().then(() => loadWordbookItem(packId, itemId))).then(
      (d) => setDetails((all) => ({ ...all, [itemId]: d ?? "failed" })),
      () => setDetails((all) => ({ ...all, [itemId]: "failed" })),
    );
  };

  if (!shown) {
    if (!failed) return <Loading />;
    return (
      <div className={w.panel}>
        <LoadFailed onRetry={retry} />
      </div>
    );
  }
  const { book } = shown;
  // The tab and order the rows on screen were loaded for.
  const view = shown.query;
  if (book.seen === 0)
    return (
      <div className={w.panel}>
        <Empty />
      </div>
    );

  // Matches, a page of them, while filtering; otherwise the page the server sent.
  const waiting = busy || (filtering && !filtered);
  const shownEntries = filtered && matchPage ? filtered.slice(matchPage.offset, matchPage.offset + WORDBOOK.pageSize) : book.entries;
  const pageNumber = matchPage?.page ?? book.page;
  const pageCount = matchPage?.pageCount ?? book.pageCount;

  let contents: ReactNode;
  if (everythingFailed)
    contents = (
      <>
        <Filters tiers={tiers} tab={query.tab} filters={filters} onChange={(f) => remember(f, query.order)} />
        <LoadFailed onRetry={retry} />
      </>
    );
  else if (failed) contents = <LoadFailed onRetry={retry} />;
  else if (view.tab === "missed" && book.missedCount === 0)
    contents = <Message title={s.noMissesTitle} text={s.noMissesBody} />;
  else if (view.tab === "best" && book.bestCount === 0)
    contents = <Message title={s.noBestTitle} text={fill(s.noBestBody, { n: WORDBOOK.bestMinAnswers })} />;
  else
    contents = (
      <>
        {view.tab === "missed" && <PracticeMissed pack={pack} userId={userId} />}
        {view.tab === "missed" ? (
          <>
            <div className={w.tools}>
              {book.missedCount > 1 && (
                <label className={w.order}>
                  <span className={w.orderLabel}>{s.order}</span>
                  <select
                    className={w.orderSelect}
                    value={query.order}
                    onPointerEnter={prefetchOrders}
                    onFocus={prefetchOrders}
                    onChange={(e) => reorder(pickOrder(e.target.value))}>
                    {ORDERS.map((o) => (
                      <option key={o} value={o}>
                        {ORDER_NAMES[o]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <AnkiExportButton pack={pack} order={query.order} onFail={setExportFailed} />
            </div>
            {exportFailed && (
              <p className={`${w.intro} ${w.exportError}`} role="alert">
                {s.ankiExportError}
              </p>
            )}
          </>
        ) : (
          <p className={w.intro}>{fill(s.bestIntro, { n: WORDBOOK.bestMinAnswers })}</p>
        )}
        <Filters tiers={tiers} tab={query.tab} filters={filters} onChange={(f) => remember(f, query.order)} />
        {filtered?.length === 0 ? (
          <Message title={s.noMatchesTitle} text={s.noMatchesBody}>
            <Button className={w.plain} onClick={clear}>
              {s.clearFilters}
            </Button>
          </Message>
        ) : (
        <ol ref={listRef} className={`${w.list} ${waiting ? w.busy : ""}`} aria-busy={waiting}>
          {shownEntries.map((e) => (
            <Row
              key={e.itemId}
              id={`${id}-${e.itemId}`}
              pack={pack}
              entry={e}
              tab={view.tab}
              order={view.order}
              open={openId === e.itemId}
              detail={detailCache.peek(detailKeyOf(scope, e.itemId)) ?? details[e.itemId]}
              onToggle={() => toggle(e.itemId)}
            />
          ))}
        </ol>
        )}
        {pageCount > 1 && <Pager page={pageNumber} pageCount={pageCount} busy={waiting} onTurn={turn} onPrefetch={prefetchPageAt} />}
      </>
    );

  return (
    <Tabs tabs={TABS} value={query.tab} onValueChange={pick} className={w.book}>
      <TabList label={s.tabsLabel} className={w.tabs}>
        {TABS.map((t) => (
          <Tab key={t} value={t} className={w.tab} onPointerEnter={() => prefetchTab(t)} onFocus={() => prefetchTab(t)}>
            {t === "missed" ? s.missed : s.best}
            <span className={w.tabCount}>
              {filtered && t === view.tab
                ? fill(s.filteredCount, { n: filtered.length, total: t === "missed" ? book.missedCount : book.bestCount })
                : t === "missed"
                  ? book.missedCount
                  : book.bestCount}
            </span>
          </Tab>
        ))}
      </TabList>

      <TabPanel value={query.tab} className={w.panel}>
        {contents}
      </TabPanel>
    </Tabs>
  );
}

/** The chip text for a Game filter other than ALL. */
const GAME_CHIPS = { "word-strike": s.chipWordStrike, gap: s.chipGap } as const;

/** The difficulty a tier is shown as, named as the duel setup names it: the one whose top tier it is. */
const TIER_NAMES = Object.fromEntries(DIFFICULTIES.map((d) => [MAX_TIER[d], strings.difficulty.names[d]]));

/**
 * The search box (named by an aria label) and a FILTER button above a tab's
 * list. The button opens a panel of labelled Game, Difficulty and (MISSED
 * only) When toggles (the Difficulty toggles list the tiers the pack has) and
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
  const gameName = (g: GameFilter) => (g === "all" ? s.filterAll : strings.modes[g === "gap" ? "gap-guard" : g].toUpperCase());
  const tierName = (n: number) => TIER_NAMES[n] ?? String(n);
  const filterButton = useRef<HTMLButtonElement>(null);
  const chipList = useRef<HTMLUListElement>(null);
  // The × that removes a chip is gone afterwards, so focus moves on first: to
  // the other chip's ×, or to FILTER when it was the last one.
  const removeChip = (clicked: HTMLButtonElement, next: WordbookFilters) => {
    const other = [...(chipList.current?.querySelectorAll("button") ?? [])].find((b) => b !== clicked);
    (other ?? filterButton.current)?.focus();
    onChange(next);
  };
  const tierOptions = ["all", ...tiers.map(String)];
  const chips = [
    ...(filters.game === "all"
      ? []
      : [{ key: "game", text: GAME_CHIPS[filters.game], clear: { ...filters, game: "all" as const } }]),
    ...(filters.tier === "all"
      ? []
      : [{ key: "tier", text: tierName(filters.tier), clear: { ...filters, tier: "all" as const } }]),
    ...(filters.when === "all"
      ? []
      : [{ key: "when", text: WHEN_NAMES[filters.when], clear: { ...filters, when: "all" as const } }]),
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
        <Popover
          label={s.filterButton}
          className={w.filterPanel}
          trigger={
            <Button ref={filterButton} className={w.plain}>
              {chips.length > 0 ? fill(s.filterCount, { n: chips.length }) : s.filterButton}
            </Button>
          }
        >
          <span className={w.filterLabel} aria-hidden="true">{s.gameFilter.toUpperCase()}</span>
          <ToggleGroup
            label={s.gameFilter}
            className={w.filterToggles}
            orientation="vertical"
            options={GAMES}
            value={filters.game}
            onValueChange={(game) => onChange({ ...filters, game })}
            renderOption={gameName}
          />
          <span className={w.filterLabel} aria-hidden="true">{s.difficultyFilter.toUpperCase()}</span>
          <ToggleGroup
            label={s.difficultyFilter}
            className={w.filterToggles}
            orientation="vertical"
            options={tierOptions}
            value={String(filters.tier)}
            onValueChange={(v) => onChange({ ...filters, tier: tiers.find((n) => String(n) === v) ?? "all" })}
            renderOption={(v) => (v === "all" ? s.filterAll : tierName(Number(v)))}
          />
          {tab === "missed" && (
            <>
              <span className={w.filterLabel} aria-hidden="true">{s.whenFilter.toUpperCase()}</span>
              <ToggleGroup
                label={s.whenFilter}
                className={w.filterToggles}
                orientation="vertical"
                options={WHENS}
                value={filters.when}
                onValueChange={(when) => onChange({ ...filters, when })}
                renderOption={(v) => WHEN_NAMES[v]}
              />
            </>
          )}
        </Popover>
      </div>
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
  onPrefetch,
}: {
  page: number;
  pageCount: number;
  busy: boolean;
  onTurn: (page: number) => void;
  /** Hovering or focusing an arrow asks for the page it would turn to. */
  onPrefetch: (page: number) => void;
}) {
  return (
    <div className={`${w.pager} ${busy ? w.pagerBusy : ""}`}>
      <Button
        className={`${w.plain} ${w.pageButton}`}
        aria-label={s.previousPage}
        aria-disabled={page === 1}
        onClick={() => onTurn(page - 1)}
        onPointerEnter={() => onPrefetch(page - 1)}
        onFocus={() => onPrefetch(page - 1)}
      >
        {s.previous}
      </Button>
      {/* A status, so the new page is read out when it arrives while focus stays on the arrow. */}
      <span className={w.pageNumber} role="status" aria-label={fill(s.pageAria, { page, count: pageCount })}>
        <span aria-hidden="true">{fill(s.pageNumber, { page, count: pageCount })}</span>
        <span className={styles.srOnly}>{fill(s.pageAria, { page, count: pageCount })}</span>
      </span>
      <Button
        className={`${w.plain} ${w.pageButton}`}
        aria-label={s.nextPage}
        aria-disabled={page === pageCount}
        onClick={() => onTurn(page + 1)}
        onPointerEnter={() => onPrefetch(page + 1)}
        onFocus={() => onPrefetch(page + 1)}
      >
        {s.next}
      </Button>
    </div>
  );
}

/**
 * EXPORT TO ANKI: builds the `.apkg` of every missed item, in the MISSED
 * tab's current order, in the browser. The missed list and the deck writer
 * load only on tap; while they load and the deck is built the button reads
 * EXPORTING… and ignores taps, holding the idle label's width so the row
 * doesn't jump. It is aria-disabled rather than disabled so keyboard focus
 * stays on it.
 */
function AnkiExportButton({
  pack,
  order,
  onFail,
}: {
  pack: LanguagePack;
  order: WordbookOrder;
  onFail: (failed: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);

  const exportDeck = async () => {
    if (busy) return;
    setBusy(true);
    onFail(false);
    try {
      const [entries, { exportAnkiDeck }] = await Promise.all([
        loadMissedForExport(pack.meta.id, order),
        import("@/lib/ankiDownload"),
      ]);
      if (!entries) throw new Error("The missed list didn't load for the Anki export.");
      await exportAnkiDeck(pack, entries, new Date());
    } catch (error) {
      // warn, not error: the player already sees the error line, and Next's dev overlay counts console.error as an Issue.
      console.warn(error);
      onFail(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button className={`${w.plain} ${w.export}`} onClick={exportDeck} aria-disabled={busy} aria-busy={busy}>
      {/* Both labels share one grid cell, so the button keeps the wider one's width. */}
      <span className={busy ? w.exportHidden : undefined}>{s.ankiExport}</span>
      <span className={busy ? undefined : w.exportHidden}>{s.ankiExporting}</span>
    </Button>
  );
}

function whenText(d: Date | null): string {
  if (!d) return s.none;
  const n = daysSince(d);
  return n === 0 ? strings.dates.today : n === 1 ? strings.dates.yesterday : fill(strings.dates.daysAgo, { n });
}

const secondsText = (ms: number | null) => (ms == null ? s.none : fill(s.seconds, { n: (ms / 1000).toFixed(1) }));
const missesText = (n: number) => (n === 1 ? s.oneMiss : fill(s.misses, { n }));
const percent = (right: number, total: number) => Math.round((100 * right) / Math.max(total, 1));

function Row({
  id,
  pack,
  entry,
  tab,
  order,
  open,
  detail,
  onToggle,
}: {
  id: string;
  pack: LanguagePack;
  entry: WordbookEntry;
  tab: WordbookTab;
  order: WordbookOrder;
  open: boolean;
  detail: WordbookDetail | "failed" | undefined;
  onToggle: () => void;
}) {
  const item = findItem(pack, entry.itemId);
  if (!item) return null;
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
      <Button className={w.head} aria-expanded={open} aria-controls={`${id}-details`} onClick={onToggle}>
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
      {open && <Details id={`${id}-details`} pack={pack} entry={entry} detail={detail} />}
    </li>
  );
}

function Details({
  id,
  pack,
  entry,
  detail,
}: {
  id: string;
  pack: LanguagePack;
  entry: WordbookEntry;
  detail: WordbookDetail | "failed" | undefined;
}) {
  const { target, base } = pack.meta;
  const languageOf = (kind: PromptKind) => (kind === "toBase" ? base : target);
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
    { label: s.run, value: ready ? String(ready.run) : pending },
    { label: s.tooSlow, value: String(entry.timeouts) },
    {
      label: s.averageAnswer,
      value: ready ? (secondsText(ready.averageMs)) : pending,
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
              const filled = Math.round((METER_SQUARES * k.right) / Math.max(total, 1));
              return (
                <li key={k.kind} className={w.kind}>
                  <span className={w.kindName}>
                    {fill(s.promptKinds[k.kind], { language: languageOf(k.kind).name })}
                  </span>
                  <span className={w.meter} role="img" aria-label={fill(s.meterAria, { n: pct })}>
                    {Array.from({ length: METER_SQUARES }, (_, i) => (
                      <span key={i} className={i < filled ? w.meterOn : w.meterOff} />
                    ))}
                  </span>
                  <span className={w.kindCount}>{fill(s.rightOf, { right: k.right, total })}</span>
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
                    <LangSpan t={langText(languageOf(g.kind), g.given)} className={w.givenText} />
                  </del>
                  {g.count > 1 && (
                    <span className={w.givenCount} aria-label={fill(s.timesAria, { n: g.count })}>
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
