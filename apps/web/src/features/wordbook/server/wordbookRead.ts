import type { AppWordbook } from "@fluency-arcade/core/features/wordbook/wordbook";
import { isPackId } from "@fluency-arcade/core/packs/index";

import { readAnswerRows } from "@/features/study/server/data/due";

import { readWordbookBoards } from "./wordbookBoards";
import { readWordbookGroups } from "./wordbookGroups";

import "server-only";

/**
 * An account's Wordbook in one pack for the mobile app: every item grouped
 * by label, whole (the app shows each group's first rows and applies the
 * search and filters itself, as the web does while filtering), with FOCUS
 * TODAY and PROGRESS, both from one read of its round log. Null for a pack the server doesn't know. The caller
 * has read the session: the mobile app's Wordbook route.
 */
export async function readAppWordbook(
  userId: string,
  packId: unknown,
): Promise<AppWordbook | null> {
  if (!isPackId(packId)) {
    return null;
  }

  const rows = readAnswerRows(userId, packId);
  const [book, boards] = await Promise.all([
    readWordbookGroups(userId, packId, "all", rows),
    readWordbookBoards(userId, packId, rows),
  ]);

  return { book, boards };
}
