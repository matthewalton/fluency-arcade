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

import { HISTORY_LIMITS } from "@fluency-arcade/core/config/game";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { and, eq, inArray, sql, sum } from "drizzle-orm";
import { z } from "zod";

import type { DailyStatus } from "@/features/daily/daily";
import { type MissedLists, missedListsOf } from "@/features/study/missedLists";
import type { VersusRecord } from "@/features/versus/versusRecord";

import { readDailyStatus } from "../features/daily/server/data/daily";
import { readMissedLists } from "../features/study/server/data/missed";
import { readVersusRecord } from "../features/versus/server/data/versusRecord";
import { currentUserId } from "./auth";
import { readWordNotes } from "./data/notes";
import { getDb } from "./db";
import { itemStat, PROMPT_KINDS } from "./schema";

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

/** The items missed in one game: at most a game's rounds, each an item id. */
const missedSchema = z
  .array(z.string().min(1).max(100))
  .min(1)
  .max(HISTORY_LIMITS.maxRounds);

/** What game over's tip needs about the items one game missed. */
export interface GameOverReads {
  /**
   * How often the account has missed each item in this pack (wrong answers
   * and timeouts, every prompt kind); an item never played is left out.
   * Null for a guest (ADR 0008).
   */
  totals: Partial<Record<string, number>> | null;
  /** Each item's word note, for guests and accounts alike: notes are pack content. */
  notes: Partial<Record<string, string>>;
}

/**
 * What the game over coach needs about the items missed in one game, in one
 * read so it lands in one go. Null for a pack that isn't one or ids that
 * aren't a list of ids; the totals read only the account's own rows, so an
 * id the pack doesn't have finds nothing.
 */
export async function loadGameOverReads(
  packId: unknown,
  itemIds: unknown,
): Promise<GameOverReads | null> {
  const ids = missedSchema.safeParse(itemIds);

  if (!ids.success || !isPackId(packId)) {
    return null;
  }

  const unique = [...new Set(ids.data)];
  const [userId, allNotes] = await Promise.all([
    currentUserId(),
    readWordNotes(packId),
  ]);
  const notes = Object.fromEntries(
    unique.flatMap((id) => {
      const note = allNotes.get(id);

      return note === undefined ? [] : [[id, note]];
    }),
  );

  return {
    totals: userId ? await missTotals(userId, packId, unique) : null,
    notes,
  };
}

async function missTotals(
  userId: string,
  packId: string,
  itemIds: string[],
): Promise<Partial<Record<string, number>>> {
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
        inArray(itemStat.itemId, itemIds),
      ),
    )
    .groupBy(itemStat.itemId);

  return Object.fromEntries(rows.map((r) => [r.itemId, r.missed]));
}
