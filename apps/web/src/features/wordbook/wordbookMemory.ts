import {
  isFiltering,
  LABEL_GAMES,
  NO_FILTERS,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";

/** One key per language pack: the whole Wordbook keeps one search and filters. */
const keyOf = (packId: string) => `word-duel:wordbook:${packId}`;

const pick = <T extends string>(
  v: unknown,
  values: readonly T[],
  fallback: T,
): T => values.find((x) => x === v) ?? fallback;

/**
 * The search and filters a stored string says, with anything unreadable or
 * out of range (a tier the pack no longer has) falling back to unset.
 */
export function parseMemory(
  raw: string | null,
  tiers: readonly number[],
): WordbookFilters {
  let v: unknown;

  try {
    v = raw ? JSON.parse(raw) : null;
  } catch {
    return NO_FILTERS;
  }

  if (typeof v !== "object" || v === null) {
    return NO_FILTERS;
  }

  const r = v as Record<string, unknown>;

  return {
    ...NO_FILTERS,
    text: typeof r.text === "string" ? r.text : "",
    game: pick(r.game, LABEL_GAMES, "all"),
    tier: typeof r.tier === "number" && tiers.includes(r.tier) ? r.tier : "all",
  };
}

/** The stored string for one pack, for `parseMemory`; null when none or storage is blocked. */
export function storedMemory(packId: string): string | null {
  try {
    return window.localStorage.getItem(keyOf(packId));
  } catch {
    return null;
  }
}

/** Remembers the Wordbook's search and filters for a pack, or forgets them (null, or all unset). */
export function writeMemory(
  packId: string,
  filters: WordbookFilters | null,
): void {
  try {
    const key = keyOf(packId);

    if (!filters || !isFiltering(filters)) {
      window.localStorage.removeItem(key);
    } else {
      const { text, game, tier } = filters;

      window.localStorage.setItem(key, JSON.stringify({ text, game, tier }));
    }
  } catch {
    // Blocked storage: the Wordbook starts fresh each visit, as before.
  }
}
