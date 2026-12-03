"use server";

/*
 * The account reads a screen makes after the player acts, with no page
 * render to carry them: at a duel's start and game over, in the practice
 * chooser and after a versus match, and the word note game over's coach
 * adds (pack content, for guests too). Every first-render read lives in
 * `src/server/data/` and comes from the page's Suspense hole instead. Each of
 * these is a public endpoint, so it reads the session itself and returns
 * only the caller's own data.
 */

import { and, eq, inArray, sql, sum } from "drizzle-orm";
import { z } from "zod";

import { HISTORY_LIMITS } from "@/config/game";
import type { DailyStatus } from "@/game/daily";
import { type MissedLists, missedListsOf } from "@/lib/missedLists";
import type { VersusRecord } from "@/lib/versusRecord";
import { listPacks } from "@/packs";

import { currentUserId } from "./auth";
import { readDailyStatus } from "./data/daily";
import { readMissedLists } from "./data/missed";
import { readWordNotes } from "./data/notes";
import { readVersusRecord } from "./data/versusRecord";
import { getDb } from "./db";
import { itemStat, PROMPT_KINDS } from "./schema";

const isPackId = (id: unknown): id is string =>
  typeof id === "string" && listPacks().some((p) => p.id === id);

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

/** The signed-in account's versus record, for the record dialog; null for a guest. */
export async function loadVersusRecord(): Promise<VersusRecord | null> {
  const userId = await currentUserId();

  return userId ? readVersusRecord(userId) : null;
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

/** The items missed in one game: at most a game's rounds, each an item id. */
const missedSchema = z
  .array(z.string().min(1).max(100))
  .min(1)
  .max(HISTORY_LIMITS.maxRounds);

/**
 * How often the signed-in account has missed each of these items in this
 * pack (wrong answers and timeouts, every prompt kind), for the game over
 * coach. An item never played is left out. Null for a guest (ADR 0008), a
 * pack that isn't one or ids that aren't a list of ids; the query reads only
 * the account's own rows, so an id the pack doesn't have finds nothing.
 */
export async function loadMissTotals(
  packId: unknown,
  itemIds: unknown,
): Promise<Partial<Record<string, number>> | null> {
  const userId = await currentUserId();
  const ids = missedSchema.safeParse(itemIds);

  if (!userId || !ids.success || !isPackId(packId)) {
    return null;
  }

  const rows = await getDb()
    .select({
      itemId: itemStat.itemId,
      missed: sum(sql`${itemStat.wrong} + ${itemStat.timeouts}`).mapWith(
        Number,
      ),
    })
    .from(itemStat)
    .where(
      and(
        eq(itemStat.userId, userId),
        eq(itemStat.packId, packId),
        inArray(itemStat.itemId, [...new Set(ids.data)]),
      ),
    )
    .groupBy(itemStat.itemId);

  return Object.fromEntries(rows.map((r) => [r.itemId, r.missed]));
}

const itemIdSchema = z.string().min(1).max(100);

/**
 * The word note for the item game over's coach names, for guests and
 * accounts alike: notes are pack content, not account data. Null for an item
 * with no note, a pack with none, or input that isn't a pack and an item id.
 */
export async function loadWordNote(
  packId: unknown,
  itemId: unknown,
): Promise<string | null> {
  const id = itemIdSchema.safeParse(itemId);

  if (!isPackId(packId) || !id.success) {
    return null;
  }

  return (await readWordNotes(packId)).get(id.data) ?? null;
}
