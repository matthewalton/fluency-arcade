"use server";

import { and, eq } from "drizzle-orm";

import { type DailyStatus, shownStreak, utcDay } from "@/game/daily";
import { listPacks } from "@/packs";

import { currentUserId } from "./auth";
import { getDb } from "./db";
import { dailyStreak } from "./schema";

/**
 * Where the signed-in account stands today in this pack's daily challenge.
 * Null for a guest, who has no streak (ADR 0008).
 */
export async function loadDaily(packId: unknown): Promise<DailyStatus | null> {
  const userId = await currentUserId();

  if (!userId) {
    return null;
  }

  if (typeof packId !== "string" || !listPacks().some((p) => p.id === packId)) {
    return null;
  }

  const row = (
    await getDb()
      .select({ lastDay: dailyStreak.lastDay, current: dailyStreak.current })
      .from(dailyStreak)
      .where(
        and(eq(dailyStreak.userId, userId), eq(dailyStreak.packId, packId)),
      )
  ).at(0);
  const day = utcDay(new Date());

  return {
    day,
    streak: shownStreak(row ?? null, day),
    doneToday: row?.lastDay === day,
  };
}
