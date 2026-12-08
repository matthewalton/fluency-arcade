import { wayOf } from "../../game/minigames/shared/ids.ts";
import type { PromptKind } from "../../game/types.ts";
import type { LanguagePack } from "../../packs/types.ts";

/** A Wordbook tab's game filter: every game, or one minigame (Word Strike covers both directions). */
export const GAMES = ["all", "word-strike", "gap", "match", "typing"] as const;
export type GameFilter = (typeof GAMES)[number];

/** The web Wordbook's Game filter (#590): no Typing race, whose answers never count toward a label. */
export const LABEL_GAMES = [
  "all",
  "word-strike",
  "gap",
  "match",
] as const satisfies readonly GameFilter[];

/** Whether a prompt kind belongs to the game. */
const inGame = (kind: PromptKind, game: Exclude<GameFilter, "all">): boolean =>
  wayOf(kind).minigame === GAME_MINIGAME[game];

export const GAME_MINIGAME = {
  "word-strike": "word-strike",
  gap: "gap-guard",
  match: "matching-pairs",
  typing: "typing-race",
} as const;

/** The Wordbook's two tabs. */
export const WORDBOOK_TABS = ["missed", "best"] as const;
export type WordbookTab = (typeof WORDBOOK_TABS)[number];

/** The MISSED tab's When filter: every miss, or only items last missed in the past 7 or 30 days. */
export const WHENS = ["all", "7", "30"] as const;
export type WhenFilter = (typeof WHENS)[number];

/**
 * The MISSED tab's RUN filter: every item, or only items on a run of at least
 * 2 or 3 misses in a row in some prompt kind.
 */
export const RUNS = ["any", "2", "3"] as const;
export type RunFilter = (typeof RUNS)[number];

/** The MISSED tab's ORDER choices; BEST has one order. */
export const ORDERS = [
  "newest",
  "oldest",
  "most",
  "slowest",
  "tooSlow",
] as const;
export type WordbookOrder = (typeof ORDERS)[number];

/** The search box and the Game, Difficulty, When and RUN filters; unset unless this browser remembers them for the tab. */
export type WordbookFilters = {
  text: string;
  game: GameFilter;
  tier: "all" | number;
  when: WhenFilter;
  run: RunFilter;
};

export const NO_FILTERS: WordbookFilters = {
  text: "",
  game: "all",
  tier: "all",
  when: "all",
  run: "any",
};

/** Local midnight at the start of the day `days` ago, so "7 days" is today and the six days before it. */
const whenSince = (days: number, now: Date): Date =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);

/** The tiers a pack has, easiest first: the Difficulty filter's choices. */
export const packTiers = (pack: LanguagePack): number[] =>
  [...new Set([...pack.words, ...pack.grammar].map((i) => i.tier))].sort(
    (a, b) => a - b,
  );

/** What a row is searched and filtered by, read from the pack. */
export type ItemFacts = {
  tier: number;
  /** The target word and every accepted answer or meaning. */
  words: string[];
};

/** Whether the search box or a filter is narrowing the list. */
export const isFiltering = (f: WordbookFilters): boolean =>
  f.text.trim() !== "" ||
  f.game !== "all" ||
  f.tier !== "all" ||
  f.when !== "all" ||
  f.run !== "any";

/** How many filter groups are on (FILTER's count); the search isn't one. */
export const filtersOn = (f: WordbookFilters): number =>
  [
    f.game !== "all",
    f.tier !== "all",
    f.when !== "all",
    f.run !== "any",
  ].filter(Boolean).length;

/**
 * An item's longest run (misses in a row) in the game: each prompt kind
 * counts on its own, so two Word Strike directions never add up.
 */
export const longestRun = (
  kinds: readonly { kind: PromptKind; run: number }[],
  game: GameFilter,
): number =>
  Math.max(
    0,
    ...kinds
      .filter((k) => game === "all" || inGame(k.kind, game))
      .map((k) => k.run),
  );

/** Lower case with accents taken off, so "cafe" finds "café". */
const fold = (s: string): string =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();

/**
 * The entries that match the search and the filters, in their order. An
 * entry stays when its item has history in the chosen game, sits in the
 * chosen difficulty (tier), was last missed within the When window, is on a
 * run at least as long as RUN in the chosen game, and any of its words
 * contains the search text.
 */
export function filterEntries<
  E extends {
    itemId: string;
    kinds: { kind: PromptKind; run: number }[];
    lastMissedAt: Date | null;
  },
>(
  entries: E[],
  f: WordbookFilters,
  facts: (itemId: string) => ItemFacts | undefined,
  now: Date = new Date(),
): E[] {
  const needle = fold(f.text.trim());
  const since = f.when === "all" ? null : whenSince(Number(f.when), now);

  return entries.filter((e) => {
    const item = facts(e.itemId);

    if (!item) {
      return false;
    }

    if (since && !(e.lastMissedAt && e.lastMissedAt >= since)) {
      return false;
    }

    if (f.tier !== "all" && item.tier !== f.tier) {
      return false;
    }

    const game = f.game;

    if (game !== "all" && !e.kinds.some((k) => inGame(k.kind, game))) {
      return false;
    }

    if (f.run !== "any" && longestRun(e.kinds, game) < Number(f.run)) {
      return false;
    }

    return needle === "" || item.words.some((w) => fold(w).includes(needle));
  });
}

/** The ids that are also in `only`, in their order. */
export const keepOnly = (
  ids: readonly string[],
  only: readonly string[],
): string[] => {
  const keep = new Set(only);

  return ids.filter((id) => keep.has(id));
};

/** Every prompt kind an item can be missed in. */
export const MISSED_KINDS = [
  "toTarget",
  "toBase",
  "gap",
  "matchToTarget",
  "matchToBase",
  "typing",
] as const satisfies readonly PromptKind[];

/**
 * Missed lists (item ids per prompt kind) cut to the items in `only`, so a
 * filtered Wordbook counts and draws only what it shows. Null `only` keeps
 * every list as it is.
 */
export function narrowMissed(
  missed: Partial<Record<PromptKind, string[]>>,
  only: readonly string[] | null,
): Partial<Record<PromptKind, string[]>> {
  if (!only) {
    return missed;
  }

  const narrowed: Partial<Record<PromptKind, string[]>> = {};

  for (const kind of MISSED_KINDS) {
    const ids = missed[kind];

    if (ids) {
      narrowed[kind] = keepOnly(ids, only);
    }
  }

  return narrowed;
}
