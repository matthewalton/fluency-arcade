import { WORDBOOK } from "@fluency-arcade/core/config/game";
import {
  byLabel,
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { Shown } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  GAMES,
  NO_FILTERS,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";

/**
 * What a Wordbook URL names: how many rows each label's group shows, which
 * the server loads, and the search and filters the browser applies. The
 * language pack is not in it: the server reads the chosen one from its
 * cookie (ADR 0011). Nor is an open row: opening one is the browser's alone
 * (`useWordbookNav`).
 */
export type WordbookPlace = {
  shown: Shown;
  filters: WordbookFilters;
};

/** Each group's first rows, before SHOW 20 MORE. */
export const FIRST_SHOWN: Shown = byLabel(() => WORDBOOK.groupFirst);

/** The id of a label's group, which PROGRESS's counts jump to as `#` links. */
export const groupAnchor = (label: Label) => `group-${label}`;

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

const pick = <T extends string>(
  v: string | undefined,
  values: readonly T[],
  fallback: T,
): T => values.find((x) => x === v) ?? fallback;

/** A whole number from 1 up, or undefined. */
const counting = (v: string | undefined): number | undefined => {
  const n = Number(v);

  return Number.isInteger(n) && n >= 1 ? n : undefined;
};

/**
 * The Wordbook's URL for one place: `/wordbook?learning=25&q=gato&tier=2`,
 * leaving out each group at its first rows and every filter that is unset.
 * It is a URL so the router's own cache and prefetch serve what was already
 * seen, and Back and reload keep it.
 */
export function wordbookHref({ shown, filters }: WordbookPlace): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string, unset: string) => {
    if (value !== unset) {
      params.set(key, value);
    }
  };

  for (const label of LABELS) {
    set(label, String(shown[label]), String(WORDBOOK.groupFirst));
  }

  set("q", filters.text, NO_FILTERS.text);
  set("game", filters.game, NO_FILTERS.game);
  set("tier", String(filters.tier), String(NO_FILTERS.tier));

  const search = params.toString();

  return search ? `/wordbook?${search}` : "/wordbook";
}

/**
 * Reads a Wordbook URL's search params; anything missing or unknown (old
 * tabs, pages and ORDER among them) falls back to each group's first rows
 * and no filters.
 */
export function readWordbookUrl(params: Params): WordbookPlace {
  return {
    shown: byLabel((label) =>
      Math.max(
        WORDBOOK.groupFirst,
        counting(first(params[label])) ?? WORDBOOK.groupFirst,
      ),
    ),
    filters: {
      ...NO_FILTERS,
      text: (first(params.q) ?? "").slice(0, WORDBOOK.searchMax),
      game: pick(first(params.game), GAMES, NO_FILTERS.game),
      tier: counting(first(params.tier)) ?? NO_FILTERS.tier,
    },
  };
}
