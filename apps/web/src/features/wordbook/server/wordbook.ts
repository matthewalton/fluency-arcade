"use server";

import type {
  Wordbook,
  WordbookEntry,
} from "@fluency-arcade/core/features/wordbook/wordbook";

import { currentUserId } from "../../../server/auth";
import { readWordbook, readWordbookList } from "./wordbookRead";

/**
 * One page of the signed-in account's wordbook for one pack (`readWordbook`),
 * or with `whole`, the tab's whole list. Null for a guest or a query the
 * server can't read.
 */
export async function loadWordbook(
  packId: unknown,
  query: unknown,
  whole: unknown = false,
): Promise<Wordbook | null> {
  const userId = await currentUserId();

  return userId ? readWordbook(userId, packId, query, whole) : null;
}

/**
 * Every item of one tab for the signed-in account in one pack, in the tab's
 * order, unpaged (`readWordbookList`), for the Wordbook's search, filters and
 * Anki export. Null for a guest or a query the server can't read.
 */
export async function loadWordbookList(
  packId: unknown,
  tab: unknown,
  order: unknown,
): Promise<WordbookEntry[] | null> {
  const userId = await currentUserId();

  return userId ? readWordbookList(userId, packId, tab, order) : null;
}
