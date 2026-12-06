import { sql } from "drizzle-orm";

import { totalsByItem, type TotalsRound } from "@/features/wordbook/itemTotals";

import { getDb } from "./db";
import { itemStat } from "./schema";

import "server-only";

/**
 * The item stats write for rounds played in order: their totals added onto
 * the stored ones (ADR 0008). A query for a batch, so it lands in the same
 * transaction as the round log it counts.
 */
export function addItemStats(
  userId: string,
  packId: string,
  rounds: readonly { r: TotalsRound; at: Date }[],
) {
  return getDb()
    .insert(itemStat)
    .values(totalsByItem(rounds).map((t) => ({ userId, packId, ...t })))
    .onConflictDoUpdate({
      target: [
        itemStat.userId,
        itemStat.packId,
        itemStat.itemId,
        itemStat.promptKind,
      ],
      set: {
        right: sql`${itemStat.right} + excluded.right`,
        wrong: sql`${itemStat.wrong} + excluded.wrong`,
        timeouts: sql`${itemStat.timeouts} + excluded.timeouts`,
        // A miss in these rounds resets the run; otherwise their right answers extend it.
        streak: sql`case when excluded.last_missed_at is null then ${itemStat.streak} + excluded.streak else excluded.streak end`,
        lastOutcome: sql`excluded.last_outcome`,
        lastSeenAt: sql`excluded.last_seen_at`,
        lastMissedAt: sql`coalesce(excluded.last_missed_at, ${itemStat.lastMissedAt})`,
      },
    });
}
