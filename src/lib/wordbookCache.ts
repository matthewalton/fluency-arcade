import type { PromptKind } from "@/game/types";
import type { Wordbook, WordbookDetail, WordbookEntry, WordbookQuery } from "@/server/wordbook";
import { createCache, createLane } from "./prefetchCache.ts";

/** Quiet time before a prefetch starts; a click in that time goes first. */
const IDLE_MS = 150;
const lane = createLane(IDLE_MS);

/** Pages of a tab, by query. */
export const pageCache = createCache<Wordbook>(lane);
/** A tab's whole list in an order, for the search and filters. */
export const listCache = createCache<WordbookEntry[]>(lane);
/** An opened row's stats. */
export const detailCache = createCache<WordbookDetail>(lane);
/** The account's missed item ids per prompt kind, for the practice counts. */
export const missedCache = createCache<string[]>(lane);

const caches = [pageCache, listCache, detailCache, missedCache];

/** What an entry belongs to: one account's one language pack. */
export const scopeOf = (userId: string, packId: string) => `${userId}\u0000${packId}`;

export const pageKeyOf = (scope: string, q: WordbookQuery) => `${scope}\u0000${q.tab}\u0000${q.order}\u0000${q.page}`;
export const listCacheKeyOf = (scope: string, tab: string, order: string) => `${scope}\u0000${tab}\u0000${order}`;
export const detailKeyOf = (scope: string, itemId: string) => `${scope}\u0000${itemId}`;
export const missedKeyOf = (scope: string, kind: PromptKind) => `${scope}\u0000${kind}`;

/**
 * Forget everything the Wordbook has seen: a duel is sent (new answers change
 * the lists, counts and stats) or the account signs out. A new account or
 * language pack needs no call: its keys differ.
 */
export function clearWordbookCache() {
  for (const c of caches) c.clear();
}

/** Drop prefetches still waiting, when the Wordbook is left; what is cached stays. */
export function cancelWordbookPrefetches() {
  for (const c of caches) c.cancelPrefetches();
}
