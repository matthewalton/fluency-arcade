"use server";

/*
 * The account reads a screen makes after the player acts, with no page
 * render to carry them: at a duel's start and game over, in the practice
 * chooser, after a versus match and on the Wordbook's Anki export, and the
 * word note game over's coach
 * adds (pack content, for guests too). Every first-render read lives in
 * `src/server/data/` and comes from the page's Suspense hole instead. Each of
 * these is a public endpoint, so it reads the session itself and returns
 * only the caller's own data.
 */

import type { GameOverReads } from "@fluency-arcade/core/features/coach/gameOverReads";
import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import type { VersusRecord } from "@fluency-arcade/core/features/versus/versusRecord";
import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { DueCard } from "@fluency-arcade/core/game/fsrs/dueCards";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { z } from "zod";

import { type MissedLists, missedListsOf } from "@/features/study/missedLists";

import { readGameOverReads } from "../features/coach/server/gameOverReads";
import { readDailyStatus } from "../features/daily/server/data/daily";
import { readDueCards } from "../features/study/server/data/due";
import { readMissedLists } from "../features/study/server/data/missed";
import { readVersusRecord } from "../features/versus/server/data/versusRecord";
import { readWordbookGroups } from "../features/wordbook/server/wordbookGroups";
import { currentUserId } from "./auth";
import { PROMPT_KINDS } from "./schema";

/**
 * Where the signed-in account stands today in this pack's daily challenge,
 * for a daily run's game over. Null for a guest, who has no streak (ADR 0008),
 * and for a pack that isn't one.
 */
export async function loadDaily(packId: unknown): Promise<DailyStatus | null> {
  const userId = await currentUserId();

  if (!userId || !isPackId(packId)) {
    return null;
  }

  return readDailyStatus(userId, packId);
}

/**
 * The signed-in account's versus record, with its rating in `packId`, for
 * the record dialog; null for a guest, and for a pack that isn't one.
 */
export async function loadVersusRecord(
  packId: unknown,
): Promise<VersusRecord | null> {
  const userId = await currentUserId();

  return userId && isPackId(packId) ? readVersusRecord(userId, packId) : null;
}

/**
 * The signed-in account's missed items for each prompt kind asked for: ids
 * whose last outcome in that kind wasn't right, for comebacks and practice.
 * One read for every kind, so the action queue isn't held up. Null for a guest.
 */
export async function loadMissedLists(
  packId: unknown,
  promptKinds: unknown,
): Promise<MissedLists | null> {
  const userId = await currentUserId();

  if (!userId) {
    return null;
  }

  const kinds = z
    .array(z.enum(PROMPT_KINDS))
    .min(1)
    .max(PROMPT_KINDS.length)
    .safeParse(promptKinds);

  if (!kinds.success) {
    return {};
  }

  // Not a pack: nothing missed in it.
  if (!isPackId(packId)) {
    return missedListsOf(kinds.data, []);
  }

  return readMissedLists(userId, packId, kinds.data);
}

/**
 * The signed-in account's due cards in this pack, most at risk first (#598),
 * for the draw order at a duel's start. Null for a guest, and empty for a
 * pack that isn't one.
 */
export async function loadDueCards(packId: unknown): Promise<DueCard[] | null> {
  const userId = await currentUserId();

  if (!userId) {
    return null;
  }

  return isPackId(packId) ? readDueCards(userId, packId) : [];
}

/**
 * What the game over coach needs about the items missed in one game, in one
 * read so it lands in one go: the signed-in account's miss totals, and the
 * word notes for guests too. Null for a pack that isn't one or ids that
 * aren't a list of ids.
 */
export async function loadGameOverReads(
  packId: unknown,
  itemIds: unknown,
): Promise<GameOverReads | null> {
  return readGameOverReads(await currentUserId(), packId, itemIds);
}

/**
 * Every item in the signed-in account's Wordbook for one pack, in group
 * order (`readWordbookGroups`), for the Anki export, which loads it only on
 * tap. Null for a guest or a pack the server doesn't know.
 */
export async function loadWordbookAll(
  packId: unknown,
): Promise<GroupedEntry[] | null> {
  const userId = await currentUserId();

  if (!userId || !isPackId(packId)) {
    return null;
  }

  const { groups } = await readWordbookGroups(userId, packId, "all");

  return LABELS.flatMap((label) => groups[label]);
}
