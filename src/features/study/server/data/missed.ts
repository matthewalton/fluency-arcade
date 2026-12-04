import { and, eq, inArray, ne } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { shownPackId } from "@/features/language/packCookie";
import { type MissedLists, missedListsOf } from "@/features/study/missedLists";
import { MISSED_KINDS } from "@/features/wordbook/wordbookFilter";
import type { PromptKind } from "@/game/types";

import { getCurrentUser } from "../../../../server/data/user";
import { getDb } from "../../../../server/db";
import { itemStat } from "../../../../server/schema";
import { readChosenPack } from "../../../language/server/chosenPack";
import {
  loadWordbook,
  type Wordbook,
  type WordbookQuery,
} from "../../../wordbook/server/wordbook";
import { WORDBOOK_TAG } from "../../../wordbook/server/wordbookPage";

import "server-only";

/**
 * An account's missed items in one pack for each prompt kind asked for: ids
 * whose last outcome in that kind wasn't right, for comebacks and practice.
 * One read for every kind.
 */
export async function readMissedLists(
  userId: string,
  packId: string,
  kinds: readonly PromptKind[],
): Promise<MissedLists> {
  const rows = await getDb()
    .select({ itemId: itemStat.itemId, promptKind: itemStat.promptKind })
    .from(itemStat)
    .where(
      and(
        eq(itemStat.userId, userId),
        eq(itemStat.packId, packId),
        inArray(itemStat.promptKind, [...kinds]),
        ne(itemStat.lastOutcome, "correct"),
      ),
    );

  return missedListsOf(kinds, rows);
}

/** `readMissedLists` for every prompt kind, private and updated with the Wordbook when a duel is recorded. */
async function loadAllMissed(userId: string, packId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  return readMissedLists(userId, packId, MISSED_KINDS);
}

/** The first page of an account's MISSED tab (newest first) and its counts, for the Study area's Wordbook panel. */
const FIRST_MISSED: WordbookQuery = { tab: "missed", order: "newest", page: 1 };

/**
 * The Wordbook panel's page, private and updated with the Wordbook when a
 * duel is recorded; null when it couldn't be read.
 */
async function loadFirstMissed(packId: string): Promise<Wordbook | null> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  try {
    return await loadWordbook(packId, FIRST_MISSED);
  } catch (error) {
    // The panel shows no list or counts; OPEN WORDBOOK still works. The cause goes to the server log.
    console.error(error);

    return null;
  }
}

/** What the Study area's panels show for an account; null for a guest, who sees them locked. */
export type StudyData = {
  /** Null when the Wordbook couldn't be read: the panel shows no list or counts. */
  book: Wordbook | null;
  missed: MissedLists;
} | null;

/** The Study area's panels for the signed-in player in the chosen pack, read in parallel. */
export async function loadStudy(): Promise<StudyData> {
  const [chosen, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);

  if (!user) {
    return null;
  }

  const packId = shownPackId(chosen);
  const [book, missed] = await Promise.all([
    loadFirstMissed(packId),
    loadAllMissed(user.id, packId),
  ]);

  return { book, missed };
}
