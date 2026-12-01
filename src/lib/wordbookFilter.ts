import { wayOf } from "../game/minigames/ids.ts";
import type { PromptKind } from "../game/types.ts";

/** A Wordbook tab's game filter: every game, or one minigame (Word Strike covers both directions). */
export type GameFilter = "all" | "word-strike" | "gap" | "match";

/** Whether a prompt kind belongs to the game. */
const inGame = (kind: PromptKind, game: Exclude<GameFilter, "all">): boolean => wayOf(kind).minigame === GAME_MINIGAME[game];

export const GAME_MINIGAME = { "word-strike": "word-strike", gap: "gap-guard", match: "matching-pairs" } as const;

/** The Wordbook's search box and Game and Difficulty filters; each tab starts with none set. */
export type WordbookFilters = { text: string; game: GameFilter; tier: "all" | number };

export const NO_FILTERS: WordbookFilters = { text: "", game: "all", tier: "all" };

/** What a row is searched and filtered by, read from the pack. */
export type ItemFacts = {
  tier: number;
  /** The target word and every accepted answer or meaning. */
  words: string[];
};

/** Whether the search box or a filter is narrowing the list. */
export const isFiltering = (f: WordbookFilters): boolean => f.text.trim() !== "" || f.game !== "all" || f.tier !== "all";

/** Lower case with accents taken off, so "cafe" finds "café". */
const fold = (s: string): string => s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();

/**
 * The entries that match the search and both filters, in their order. An
 * entry stays when its item has history in the chosen game and sits in the
 * chosen difficulty (tier), and any of its words contains the search text.
 */
export function filterEntries<E extends { itemId: string; kinds: { kind: PromptKind }[] }>(
  entries: E[],
  f: WordbookFilters,
  facts: (itemId: string) => ItemFacts | undefined,
): E[] {
  const needle = fold(f.text.trim());
  return entries.filter((e) => {
    const item = facts(e.itemId);
    if (!item) return false;
    if (f.tier !== "all" && item.tier !== f.tier) return false;
    const game = f.game;
    if (game !== "all" && !e.kinds.some((k) => inGame(k.kind, game))) return false;
    return needle === "" || item.words.some((w) => fold(w).includes(needle));
  });
}
