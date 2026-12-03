"use server";

import { and, asc, desc, eq, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { WORDBOOK } from "@/config/game";
import type { PromptKind } from "@/game/types";
import { pageWindow } from "@/lib/paging";
import {
  filterEntries,
  GAMES,
  isFiltering,
  type ItemFacts,
  ORDERS,
  RUNS,
  WHENS,
  WORDBOOK_TABS,
  type WordbookFilters,
  type WordbookOrder,
  type WordbookTab,
} from "@/lib/wordbookFilter";
import { rightRun } from "@/lib/wordbookRun";
import { findItem, listPacks, loadPack } from "@/packs";
import type { LanguagePack } from "@/packs/types";

import { currentUserId } from "./auth";
import { getDb } from "./db";
import { itemStat, PROMPT_KINDS, roundResult } from "./schema";
import { WORDBOOK_TAG } from "./wordbookTag";

/** One item's totals for one prompt kind, and its run there. */
type WordbookKind = {
  kind: PromptKind;
  right: number;
  wrong: number;
  timeouts: number;
  /** Misses in a row ending at the latest answer; a right answer resets it to 0. */
  run: number;
};

/** One item in the wordbook, from its item stats across prompt kinds. */
export type WordbookEntry = {
  itemId: string;
  /** In `PROMPT_KINDS` order; only kinds the item was asked in. */
  kinds: WordbookKind[];
  right: number;
  /** Wrong answers plus timeouts. */
  misses: number;
  timeouts: number;
  firstSeenAt: Date;
  lastMissedAt: Date | null;
  /** Mean time to answer across the item's rounds, timeouts left out; null if never answered. */
  averageMs: number | null;
};

/** Which page of the Wordbook to load, through the search and filters. */
export type WordbookQuery = {
  tab: WordbookTab;
  order: WordbookOrder;
  page: number;
  filters: WordbookFilters;
};

/** One page of one Wordbook tab, with the counts the whole Wordbook shows. */
export type Wordbook = {
  /** Items the account has been asked at all. */
  seen: number;
  /** Every item missed at least once. */
  missedCount: number;
  /** Every item answered at least `WORDBOOK.bestMinAnswers` times. */
  bestCount: number;
  /** The page returned: the one asked for, or the last page if that was past the end. */
  page: number;
  pageCount: number;
  /** Up to `WORDBOOK.pageSize` items, in the tab's order. */
  entries: WordbookEntry[];
  /** Every item the search and filters match, in the tab's order; null when nothing is filtering. */
  matches: WordbookEntry[] | null;
};

/** What the round log adds when a wordbook row opens. */
export type WordbookDetail = {
  /** Right answers in a row, newest first, across prompt kinds. */
  rightInARow: number;
  /** Mean time to answer over every round, timeouts left out; null if never answered. */
  averageMs: number | null;
  /** Distinct wrong answers, most often given first. */
  wrongAnswers: { given: string; kind: PromptKind; count: number }[];
};

const isPackId = (id: unknown): id is string =>
  typeof id === "string" && listPacks().some((p) => p.id === id);

const querySchema = z.strictObject({
  tab: z.enum(WORDBOOK_TABS),
  order: z.enum(ORDERS),
  page: z.int().min(1),
  filters: z.strictObject({
    text: z.string().max(WORDBOOK.searchMax),
    game: z.enum(GAMES),
    tier: z.union([z.literal("all"), z.int().min(1)]),
    when: z.enum(WHENS),
    run: z.enum(RUNS),
  }),
});

const itemIds = new Map<string, Set<string>>();

/** Every item id in the pack, retired ones included (ids are never reused). Loads the pack on first use. */
async function loadItemIds(packId: string): Promise<Set<string>> {
  let ids = itemIds.get(packId);

  if (!ids) {
    const pack = await loadPack(packId);

    ids = new Set([...pack.words, ...pack.grammar].map((i) => i.id));
    itemIds.set(packId, ids);
  }

  return ids;
}

/**
 * The account's item stats in one pack, for items the pack knows: one array
 * parameter, so counts and pages leave out the same unknown items.
 */
const mine = (userId: string, packId: string, ids: Set<string>) =>
  and(
    eq(itemStat.userId, userId),
    eq(itemStat.packId, packId),
    sql`${itemStat.itemId} = any(${sql.param([...ids])}::text[])`,
  );

// One item's totals across its prompt kinds, for a query grouped by item id.
const right = sql<number>`sum(${itemStat.right})::int`;
const misses = sql<number>`sum(${itemStat.wrong} + ${itemStat.timeouts})::int`;
const timeouts = sql<number>`sum(${itemStat.timeouts})::int`;
const answered = sql<number>`sum(${itemStat.right} + ${itemStat.wrong} + ${itemStat.timeouts})::int`;
const firstSeenAt = sql`min(${itemStat.firstSeenAt})`.mapWith(
  itemStat.firstSeenAt,
);
const lastMissedAt = sql`max(${itemStat.lastMissedAt})`.mapWith(
  itemStat.lastMissedAt,
);
const miss = alias(roundResult, "miss");
const lastRight = alias(roundResult, "last_right");
/** The round log of the item stat row's item and prompt kind, for a round-log alias. */
const sameItem = (
  r: typeof miss | typeof lastRight,
) => sql`${r.userId} = ${itemStat.userId} and ${r.packId} = ${itemStat.packId}
  and ${r.itemId} = ${itemStat.itemId} and ${r.promptKind} = ${itemStat.promptKind}`;
/**
 * The item stat row's run, `missRun` in SQL: the misses after its latest
 * right answer (newest first by time, then id, as the log is read), or all of
 * them if it was never right. A last outcome that was right needs no lookup.
 */
const run = sql<number>`case when ${itemStat.lastOutcome} = 'correct' then 0 else (
  select count(*)::int from ${roundResult} ${miss}
  left join lateral (
    select ${lastRight.at}, ${lastRight.id} from ${roundResult} ${lastRight}
    where ${sameItem(lastRight)} and ${lastRight.outcome} = 'correct'
    order by ${lastRight.at} desc, ${lastRight.id} desc limit 1
  ) ${sql.identifier("last")} on true
  where ${sameItem(miss)} and ${miss.outcome} <> 'correct'
    and ("last"."id" is null or (${miss.at}, ${miss.id}) > ("last"."at", "last"."id"))
) end`;
/** The item's per-prompt-kind totals and runs, as one JSON array, so a page needs no second query. */
const kinds = sql<WordbookKind[]>`json_agg(json_build_object(
  'kind', ${itemStat.promptKind}, 'right', ${itemStat.right}, 'wrong', ${itemStat.wrong}, 'timeouts', ${itemStat.timeouts},
  'run', ${run}
))`;
/**
 * An item's mean answer time over its whole round log (answered rounds only:
 * avg skips nulls). The SLOWEST order, its rows and the opened row's AVERAGE
 * all read this, so one item shows one number.
 */
const averageOf = (userId: string, packId: string, itemId: SQL | string) => sql<
  number | null
>`(
  select avg(${roundResult.answerMs})::float8 from ${roundResult}
  where ${roundResult.userId} = ${userId} and ${roundResult.packId} = ${packId} and ${roundResult.itemId} = ${itemId}
)`;

/** Which items a tab lists. */
const inTab: Record<WordbookTab, SQL> = {
  missed: sql`${misses} > 0`,
  best: sql`${answered} >= ${WORDBOOK.bestMinAnswers}`,
};

/** A tab's order; the item id last, so pages never overlap or skip an item. */
function orderOf(
  tab: WordbookTab,
  order: WordbookOrder,
  averageMs: SQL,
): SQL[] {
  const by =
    tab === "best"
      ? [sql`${right}::float8 / ${answered} desc`, desc(answered)]
      : {
          newest: [desc(lastMissedAt)],
          oldest: [asc(lastMissedAt)],
          most: [desc(misses), desc(lastMissedAt)],
          slowest: [sql`${averageMs} desc nulls last`],
          tooSlow: [desc(timeouts), desc(lastMissedAt)],
        }[order];

  return [...by, asc(itemStat.itemId)];
}

/** One tab's items in its order, unpaged; callers add `limit`/`offset` for a page. */
function tabTotals(
  userId: string,
  packId: string,
  ids: Set<string>,
  tab: WordbookTab,
  order: WordbookOrder,
) {
  const averageMs = averageOf(userId, packId, sql`${itemStat.itemId}`);

  return getDb()
    .select({
      itemId: itemStat.itemId,
      right,
      misses,
      timeouts,
      firstSeenAt,
      lastMissedAt,
      averageMs,
      kinds,
    })
    .from(itemStat)
    .where(mine(userId, packId, ids))
    .groupBy(itemStat.itemId)
    .having(inTab[tab])
    .orderBy(...orderOf(tab, order, averageMs))
    .$dynamic();
}

/** An item's rows in `PROMPT_KINDS` order, as the wordbook shows them. */
const inKindOrder = (kinds: WordbookKind[]) =>
  [...kinds].sort(
    (a, b) => PROMPT_KINDS.indexOf(a.kind) - PROMPT_KINDS.indexOf(b.kind),
  );

/** How many items the account has been asked, missed, and answered enough for BEST. */
async function countItems(userId: string, packId: string, ids: Set<string>) {
  const totals = getDb()
    .select({ misses: misses.as("misses"), answered: answered.as("answered") })
    .from(itemStat)
    .where(mine(userId, packId, ids))
    .groupBy(itemStat.itemId)
    .as("totals");
  const [counts] = await getDb()
    .select({
      seen: sql<number>`count(*)::int`,
      missed: sql<number>`(count(*) filter (where ${totals.misses} > 0))::int`,
      best: sql<number>`(count(*) filter (where ${totals.answered} >= ${WORDBOOK.bestMinAnswers}))::int`,
    })
    .from(totals);

  return counts;
}

/**
 * One page of the signed-in account's wordbook for one pack, from item
 * stats: grouped, filtered, sorted and paged in the database. A page past the
 * end gives the last page. Null for a guest or a query the server can't read.
 */
export async function loadWordbook(
  packId: unknown,
  query: unknown,
): Promise<Wordbook | null> {
  const userId = await currentUserId();
  const parsed = querySchema.safeParse(query);

  if (!userId || !isPackId(packId) || !parsed.success) {
    return null;
  }

  const ids = await loadItemIds(packId);

  if (isFiltering(parsed.data.filters)) {
    return loadMatches(userId, packId, ids, parsed.data);
  }

  const { tab, order, page: asked } = parsed.data;
  const size = WORDBOOK.pageSize;
  const pageAt = (page: number) =>
    tabTotals(userId, packId, ids, tab, order)
      .limit(size)
      .offset((page - 1) * size);

  // The page asked for is read alongside the counts; it is read again only
  // in the rare case the counts show it is now past the end.
  const [counts, askedRows] = await Promise.all([
    countItems(userId, packId, ids),
    pageAt(asked),
  ]);
  const { page, pageCount } = pageWindow(
    asked,
    tab === "missed" ? counts.missed : counts.best,
    size,
  );
  const rows = page === asked ? askedRows : await pageAt(page);

  const entries = rows.map((r) => ({ ...r, kinds: inKindOrder(r.kinds) }));

  return {
    seen: counts.seen,
    missedCount: counts.missed,
    bestCount: counts.best,
    page,
    pageCount,
    entries,
    matches: null,
  };
}

/** What the search and filters read from an item: its tier and every word that names it. */
const itemFacts =
  (pack: LanguagePack) =>
  (itemId: string): ItemFacts | undefined => {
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

/**
 * A page of the items the search and filters match: the tab's whole list is
 * read and filtered here, by the pack's words and tiers, then paged.
 */
async function loadMatches(
  userId: string,
  packId: string,
  ids: Set<string>,
  { tab, order, page: asked, filters }: WordbookQuery,
): Promise<Wordbook> {
  const [counts, rows, pack] = await Promise.all([
    countItems(userId, packId, ids),
    tabTotals(userId, packId, ids, tab, order),
    loadPack(packId),
  ]);
  const matches = filterEntries(
    rows.map((r) => ({ ...r, kinds: inKindOrder(r.kinds) })),
    filters,
    itemFacts(pack),
  );
  const size = WORDBOOK.pageSize;
  const { page, pageCount, offset } = pageWindow(asked, matches.length, size);

  return {
    seen: counts.seen,
    missedCount: counts.missed,
    bestCount: counts.best,
    page,
    pageCount,
    entries: matches.slice(offset, offset + size),
    matches,
  };
}

/**
 * Every item of one tab for the signed-in account in one pack, in the tab's
 * order, unpaged, for the Wordbook's search, filters and Anki export. Null for a guest or
 * a query the server can't read.
 */
export async function loadWordbookList(
  packId: unknown,
  tab: unknown,
  order: unknown,
): Promise<WordbookEntry[] | null> {
  const userId = await currentUserId();
  const parsed = querySchema
    .pick({ tab: true, order: true })
    .safeParse({ tab, order });

  if (!userId || !isPackId(packId) || !parsed.success) {
    return null;
  }

  const ids = await loadItemIds(packId);
  const rows = await tabTotals(
    userId,
    packId,
    ids,
    parsed.data.tab,
    parsed.data.order,
  );

  return rows.map((r) => ({ ...r, kinds: inKindOrder(r.kinds) }));
}

/** How many items the signed-in account has missed in one pack; null for a guest. */
export async function countMissed(packId: unknown): Promise<number | null> {
  const userId = await currentUserId();

  if (!userId || !isPackId(packId)) {
    return null;
  }

  const ids = await loadItemIds(packId);
  // An item is missed once any of its prompt kinds has a miss.
  const [{ n }] = await getDb()
    .select({ n: sql<number>`count(distinct ${itemStat.itemId})::int` })
    .from(itemStat)
    .where(
      and(
        mine(userId, packId, ids),
        sql`${itemStat.wrong} + ${itemStat.timeouts} > 0`,
      ),
    );

  return n;
}

/**
 * One item's details from the round log: its right answers in a row, average answer
 * time and the wrong answers given. Null for a guest or an unknown item.
 */
export async function loadWordbookItem(
  packId: unknown,
  itemId: unknown,
): Promise<WordbookDetail | null> {
  const userId = await currentUserId();

  if (
    !userId ||
    !isPackId(packId) ||
    typeof itemId !== "string" ||
    !(await loadItemIds(packId)).has(itemId)
  ) {
    return null;
  }

  return itemDetail(userId, packId, itemId);
}

/**
 * One account's details for one item, kept in the server cache under the
 * account's id, so reopening a row (this visit or the next) skips the round
 * log; a duel recorded clears it with `WORDBOOK_TAG`.
 */
async function itemDetail(
  userId: string,
  packId: string,
  itemId: string,
): Promise<WordbookDetail> {
  "use cache";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  // The round log and the item's average don't depend on each other.
  const [rounds, stats] = await Promise.all([
    getDb()
      .select({
        kind: roundResult.promptKind,
        outcome: roundResult.outcome,
        given: roundResult.given,
        answerMs: roundResult.answerMs,
      })
      .from(roundResult)
      .where(
        and(
          eq(roundResult.userId, userId),
          eq(roundResult.packId, packId),
          eq(roundResult.itemId, itemId),
        ),
      )
      .orderBy(desc(roundResult.at), desc(roundResult.id))
      .limit(WORDBOOK.roundsRead),
    getDb()
      .select({ averageMs: averageOf(userId, packId, itemId) })
      .from(itemStat)
      .where(
        and(
          eq(itemStat.userId, userId),
          eq(itemStat.packId, packId),
          eq(itemStat.itemId, itemId),
        ),
      )
      .limit(1),
  ]);

  const rightInARow = rightRun(rounds.map((r) => r.outcome));

  const averageMs = stats.at(0)?.averageMs ?? null;

  // Newest first, so on equal counts the more recent wrong answer leads.
  const wrong = new Map<string, WordbookDetail["wrongAnswers"][number]>();

  for (const r of rounds) {
    const given = r.given?.trim();

    if (r.outcome !== "wrong" || !given) {
      continue;
    }

    const key = `${r.kind}\u0000${given}`;
    const w = wrong.get(key);

    if (w) {
      w.count += 1;
    } else {
      wrong.set(key, { given, kind: r.kind, count: 1 });
    }
  }

  const wrongAnswers = [...wrong.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, WORDBOOK.wrongAnswersShown);

  return { rightInARow, averageMs, wrongAnswers };
}
