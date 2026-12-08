import {
  type MissedLists,
  missedListsOf,
} from "@fluency-arcade/core/features/study/missedLists";
import { MISSED_KINDS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { PromptKind } from "@fluency-arcade/core/game/types";
import { and, eq, inArray, ne } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { shownPackId } from "@/features/language/packCookie";

import { getCurrentUser } from "../../../../server/data/user";
import { getDb } from "../../../../server/db";
import { itemStat } from "../../../../server/schema";
import { readChosenPack } from "../../../language/server/chosenPack";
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

/**
 * `readMissedLists` for every prompt kind, private and updated with the
 * Wordbook when a duel is recorded.
 */
async function loadMissedLists(userId: string, packId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  return readMissedLists(userId, packId, MISSED_KINDS);
}

/**
 * The signed-in player's missed items in the chosen pack, every prompt kind,
 * so a practice duel has them before START; null for a guest.
 */
export async function loadChosenMissedLists(): Promise<MissedLists | null> {
  const [chosen, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);

  return user ? loadMissedLists(user.id, shownPackId(chosen)) : null;
}
