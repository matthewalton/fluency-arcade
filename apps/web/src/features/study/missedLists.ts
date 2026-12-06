import type { PromptKind } from "@fluency-arcade/core/game/types";

/** The account's missed items (ids) per prompt kind; a kind is missing until it loads. */
export type MissedLists = Partial<Record<PromptKind, string[]>>;

/** Missed rows grouped into one list per kind asked for, empty where nothing was missed. */
export function missedListsOf(
  kinds: readonly PromptKind[],
  rows: readonly { itemId: string; promptKind: PromptKind }[],
): MissedLists {
  const lists: MissedLists = {};

  for (const kind of kinds) {
    lists[kind] = rows
      .filter((r) => r.promptKind === kind)
      .map((r) => r.itemId);
  }

  return lists;
}
