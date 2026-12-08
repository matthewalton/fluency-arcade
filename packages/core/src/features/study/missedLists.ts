import { isPromptKind } from "../../game/minigames/shared/ids.ts";
import type { PromptKind } from "../../game/types.ts";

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

/** Whether a value read from the server is missed lists: a list of item ids per prompt kind. */
export const isMissedLists = (value: unknown): value is MissedLists =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.entries(value).every(
    ([kind, ids]) =>
      isPromptKind(kind) &&
      Array.isArray(ids) &&
      ids.every((id) => typeof id === "string"),
  );
