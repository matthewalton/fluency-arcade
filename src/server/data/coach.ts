import { and, count, desc, eq, gt, max, ne } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { COACH } from "@/config/game";
import { utcDay } from "@/game/daily";
import { type CoachTip, type HubStats, hubTip } from "@/lib/coachTip";

import { getDb } from "../db";
import { bestScore, dailyStreak, duel, roundResult } from "../schema";
import { WORDBOOK_TAG } from "../wordbookPage";
import { BESTS_TAG } from "./bests";
import { DAILY_TAG } from "./daily";
import { readWordNotes } from "./notes";

import "server-only";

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
 * Stik's tip on the hub: the guest tip for a guest (ADR 0008), or the one
 * picked from the account's stats in this pack, with the word note of a
 * word it names. Private, and updated with
 * any of the tags of the stats it reads (a duel, a daily run or a best).
 * Its client stale time (5 minutes) is the coach bubble's cache window: a hub
 * restored from the browser's cache within it shows the tip at once, a hub
 * loaded after it plays the arrival again.
 */
export async function loadHubTip(
  userId: string | null,
  packId: string,
): Promise<CoachTip> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG, DAILY_TAG, BESTS_TAG);

  const today = utcDay(new Date());

  if (!userId) {
    return hubTip(null, today, new Map());
  }

  const [stats, notes] = await Promise.all([
    hubStats(userId, packId),
    readWordNotes(packId),
  ]);

  return hubTip(stats, today, notes);
}
