import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import {
  type GameFilter,
  isFiltering,
  NO_FILTERS,
  ORDERS,
  RUNS,
  WHENS,
  type WordbookFilters,
  type WordbookOrder,
} from "./wordbookFilter.ts";

const GAME_VALUES = [
  "all",
  "word-strike",
  "gap",
] as const satisfies readonly GameFilter[];

/** The tiers a pack has, easiest first: the Difficulty filter's choices. */
export const packTiers = (pack: LanguagePack): number[] =>
  [...new Set([...pack.words, ...pack.grammar].map((i) => i.tier))].sort(
    (a, b) => a - b,
  );

/** What one tab remembers: its search and filters, and (MISSED only) its ORDER. */
export type WordbookMemory = { filters: WordbookFilters; order: WordbookOrder };

export const NO_MEMORY: WordbookMemory = {
  filters: NO_FILTERS,
  order: "newest",
};

const keyOf = (packId: string, tab: string) =>
  `word-duel:wordbook:${packId}:${tab}`;

const pick = <T extends string>(
  v: unknown,
  values: readonly T[],
  fallback: T,
): T => values.find((x) => x === v) ?? fallback;

/**
 * What a stored string says, with anything unreadable or out of range
 * (a tier the pack no longer has, a When or RUN on BEST) falling back to unset.
 */
export function parseMemory(
  raw: string | null,
  tab: "missed" | "best",
  tiers: readonly number[],
): WordbookMemory {
  let v: unknown;

  try {
    v = raw ? JSON.parse(raw) : null;
  } catch {
    return NO_MEMORY;
  }

  if (typeof v !== "object" || v === null) {
    return NO_MEMORY;
  }

  const r = v as Record<string, unknown>;
  const missed = tab === "missed";

  return {
    filters: {
      text: typeof r.text === "string" ? r.text : "",
      game: pick(r.game, GAME_VALUES, "all"),
      tier:
        typeof r.tier === "number" && tiers.includes(r.tier) ? r.tier : "all",
      when: missed ? pick(r.when, WHENS, "all") : "all",
      run: missed ? pick(r.run, RUNS, "any") : "any",
    },
    order: missed ? pick(r.order, ORDERS, "newest") : "newest",
  };
}

/** The stored string for one pack's tab, for `parseMemory`; null when none or storage is blocked. */
export function storedMemory(
  packId: string,
  tab: "missed" | "best",
): string | null {
  try {
    return window.localStorage.getItem(keyOf(packId, tab));
  } catch {
    return null;
  }
}

/** Remembers a tab's search, filters and ORDER, or forgets them (null, or all unset). */
export function writeMemory(
  packId: string,
  tab: "missed" | "best",
  memory: WordbookMemory | null,
): void {
  try {
    const key = keyOf(packId, tab);

    if (
      !memory ||
      (!isFiltering(memory.filters) && memory.order === "newest")
    ) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(
        key,
        JSON.stringify({ ...memory.filters, order: memory.order }),
      );
    }
  } catch {
    // Blocked storage: the Wordbook starts fresh each visit, as before.
  }
}
