import { COACH } from "@fluency-arcade/core/config/game";
import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import { and, eq, gt, ne, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import {
  type WeekStats,
  type WeekTip,
  weekTip,
} from "@/features/coach/weekSummary";

import { currentUserId } from "../../../../server/auth";
import { getDb } from "../../../../server/db";
import { dailyStreak, duel, roundResult } from "../../../../server/schema";
import { DAILY_TAG } from "../../../daily/server/data/daily";
import { WORDBOOK_TAG } from "../../../wordbook/server/wordbookPage";

import "server-only";

const DAY_MS = 86_400_000;

/** A time the database worked out (ms since the epoch); null when no round matched. */
const ms = (value: unknown) => (value == null ? null : Number(value));

/** The account's rounds and streak in one pack that the weekly summary reads. */
async function weekStats(userId: string, packId: string): Promise<WeekStats> {
  const db = getDb();
  const now = Date.now();
  const weekAgo = new Date(now - COACH.weekDays * DAY_MS);
  const twoWeeksAgo = new Date(now - 2 * COACH.weekDays * DAY_MS);
  const missed = ne(roundResult.outcome, "correct");
  const thisWeek = gt(roundResult.at, weekAgo);
  const at = sql`extract(epoch from ${roundResult.at}) * 1000`;
  const [played, items, streak] = await Promise.all([
    db
      .select({ id: duel.id })
      .from(duel)
      .where(and(eq(duel.userId, userId), eq(duel.packId, packId)))
      .limit(1),
    db
      .select({
        itemId: roundResult.itemId,
        missed: sql`count(*) filter (where ${and(missed, thisWeek)})`.mapWith(
          Number,
        ),
        missedBefore:
          sql`count(*) filter (where ${missed} and not (${thisWeek}))`.mapWith(
            Number,
          ),
        lastMissedAt:
          sql`max(${at}) filter (where ${and(missed, thisWeek)})`.mapWith(ms),
        lastRightAt:
          sql`max(${at}) filter (where ${roundResult.outcome} = 'correct' and ${thisWeek})`.mapWith(
            ms,
          ),
      })
      .from(roundResult)
      .where(
        and(
          eq(roundResult.userId, userId),
          eq(roundResult.packId, packId),
          gt(roundResult.at, twoWeeksAgo),
        ),
      )
      .groupBy(roundResult.itemId),
    db
      .select({ lastDay: dailyStreak.lastDay, current: dailyStreak.current })
      .from(dailyStreak)
      .where(
        and(eq(dailyStreak.userId, userId), eq(dailyStreak.packId, packId)),
      ),
  ]);

  return { played: played.length > 0, items, streak: streak.at(0) ?? null };
}

/**
 * Stik's weekly summary on the Wordbook, from the signed-in account's stats
 * in this pack; null for a guest, who gets no coach (ADR 0008). Cached like
 * the Wordbook's page (`loadWordbookGroups`), and updated with the tags of the
 * stats it reads (a duel or a daily run).
 */
export async function loadWeekSummary(packId: string): Promise<WeekTip | null> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG, DAILY_TAG);

  const userId = await currentUserId();

  return userId
    ? weekTip(await weekStats(userId, packId), utcDay(new Date()))
    : null;
}
