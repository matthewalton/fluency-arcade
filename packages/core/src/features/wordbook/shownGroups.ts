import { WORDBOOK } from "../../config/game.ts";
import { byLabel, type Label, LABELS } from "./itemLabel.ts";
import type { Shown } from "./wordbook.ts";
import {
  filterEntries,
  isFiltering,
  type ItemFacts,
  type WordbookFilters,
} from "./wordbookFilter.ts";

/** Each group's first rows, before SHOW 20 MORE. */
export const FIRST_SHOWN: Shown = byLabel(() => WORDBOOK.groupFirst);

/** What one label's group shows. */
export type ShownGroup<E> = {
  rows: E[];
  /** Every item with the label. */
  total: number;
  /** How many of them match while the search or a filter is on; null when nothing is filtering. */
  matched: number | null;
  /** How many SHOW MORE adds: up to `WORDBOOK.groupMore`, 0 when every row is shown. */
  more: number;
};

/**
 * Which rows each group shows. Without every item, the rows the server sent
 * for each group. With them (sent while the search or a filter is on), the
 * browser filters each group and shows its first `shown` matches; `matches`
 * is every match in group order, for practice and the Anki export, and null
 * when nothing is filtering.
 */
export function shownGroups<
  E extends Parameters<typeof filterEntries>[0][number],
>(
  sent: {
    counts: Record<Label, number>;
    groups: Record<Label, E[]>;
    whole: boolean;
  },
  asked: {
    filters: WordbookFilters;
    shown: Shown;
    facts: (itemId: string) => ItemFacts | undefined;
  },
): { groups: Record<Label, ShownGroup<E>>; matches: E[] | null } {
  const filtering = sent.whole && isFiltering(asked.filters);
  const lists = byLabel((label) =>
    filtering
      ? filterEntries(sent.groups[label], asked.filters, asked.facts)
      : sent.groups[label],
  );
  const groups = byLabel((label): ShownGroup<E> => {
    const list = lists[label];
    const total = sent.counts[label];
    const matched = filtering ? list.length : null;
    const rows = sent.whole ? list.slice(0, asked.shown[label]) : list;

    return {
      rows,
      total,
      matched,
      more: Math.min(WORDBOOK.groupMore, (matched ?? total) - rows.length),
    };
  });

  return {
    groups,
    matches: filtering ? LABELS.flatMap((label) => lists[label]) : null,
  };
}
