"use server";

import {
  and,
  count,
  desc,
  eq,
  gt,
  inArray,
  max,
  ne,
  sql,
  sum,
} from "drizzle-orm";
import { z } from "zod";

import { COACH, HISTORY_LIMITS } from "@/config/game";
import { utcDay } from "@/game/daily";
import { type CoachTip, type HubStats, hubTip } from "@/lib/coachTip";
import { listPacks } from "@/packs";

import { currentUserId } from "./auth";
import { getDb } from "./db";
import { bestScore, dailyStreak, duel, itemStat, roundResult } from "./schema";

/** The signed-in account's stats in one pack that the hub coach reads. */
async function hubStats(userId: string, packId: string): Promise<HubStats> {
  const db = getDb();
  const since = new Date(Date.now() - COACH.weekDays * 86_400_000);
  const [played, missed, streak, best] = await Promise.all([
    db
      .select({ id: duel.id })
      .from(duel)
      .where(and(eq(duel.userId, userId), eq(duel.packId, packId)))
      .limit(1),
    // The item missed most this week; a tie goes to the latest miss.
    db
      .select({ itemId: roundResult.itemId, count: count() })
      .from(roundResult)
      .where(
        and(
          eq(roundResult.userId, userId),
          eq(roundResult.packId, packId),
          ne(roundResult.outcome, "correct"),
          gt(roundResult.at, since),
        ),
      )
      .groupBy(roundResult.itemId)
      .orderBy(desc(count()), desc(max(roundResult.at)))
      .limit(1),
    db
      .select({ lastDay: dailyStreak.lastDay, current: dailyStreak.current })
      .from(dailyStreak)
      .where(
        and(eq(dailyStreak.userId, userId), eq(dailyStreak.packId, packId)),
      ),
    db
      .select({ minigameId: bestScore.minigameId, score: bestScore.score })
      .from(bestScore)
      .where(and(eq(bestScore.userId, userId), eq(bestScore.packId, packId)))
      .orderBy(desc(bestScore.score))
      .limit(1),
  ]);

  return {
    played: played.length > 0,
    missedThisWeek: missed.at(0) ?? null,
    streak: streak.at(0) ?? null,
    best: best.at(0) ?? null,
  };
}

/**
 * Stik's tip on the hub for the signed-in account in this pack. Null for a
 * guest, whose tip needs no stats (ADR 0008), and for a pack that isn't one.
 */
export async function loadHubTip(packId: unknown): Promise<CoachTip | null> {
  const userId = await currentUserId();

  if (
    !userId ||
    typeof packId !== "string" ||
    !listPacks().some((p) => p.id === packId)
  ) {
    return null;
  }

  return hubTip(await hubStats(userId, packId), utcDay(new Date()));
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

  if (
    !userId ||
    !ids.success ||
    typeof packId !== "string" ||
    !listPacks().some((p) => p.id === packId)
  ) {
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
