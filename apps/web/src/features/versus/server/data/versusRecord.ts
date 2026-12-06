import { desc, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { cacheLife, cacheTag } from "next/cache";

import {
  type VersusRecord,
  versusRecordOf,
} from "@/features/versus/versusRecord";

import { getCurrentUser } from "../../../../server/data/user";
import { getDb } from "../../../../server/db";
import { user, versusMatch } from "../../../../server/schema";

import "server-only";

/** The tag on an account's cached versus record; the room actions that record a match, and leaving a room, update it. */
export const VERSUS_TAG = "versus";

/**
 * An account's versus record. Rivals are named by their account's current
 * name. Reads every match the account played: a few hundred short rows at
 * most for one player.
 */
export async function readVersusRecord(userId: string): Promise<VersusRecord> {
  const p1 = alias(user, "p1_user");
  const p2 = alias(user, "p2_user");
  const m = versusMatch;
  const rows = await getDb()
    .select({
      minigame: m.minigame,
      p1UserId: m.p1UserId,
      p1Current: p1.name,
      p2UserId: m.p2UserId,
      p2Current: p2.name,
      winner: m.winner,
      reason: m.reason,
      p1Hearts: m.p1Hearts,
      p2Hearts: m.p2Hearts,
      endedAt: m.endedAt,
    })
    .from(versusMatch)
    .leftJoin(p1, eq(p1.id, m.p1UserId))
    .leftJoin(p2, eq(p2.id, m.p2UserId))
    .where(or(eq(m.p1UserId, userId), eq(m.p2UserId, userId)))
    .orderBy(desc(m.endedAt));

  return versusRecordOf(rows, userId);
}

/**
 * `readVersusRecord`, private: kept by this browser's router until a room
 * action that records a match, or leaving the room, updates `VERSUS_TAG`, so
 * the record is current back on the Versus area. A match can also be recorded
 * by the room's poll, outside any server action, so it is kept only briefly
 * too. "failed" when it couldn't be read.
 */
async function loadRecord(userId: string): Promise<VersusRecord | "failed"> {
  "use cache: private";
  // The shortest life a prefetch keeps (30 seconds in the browser).
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag(VERSUS_TAG);

  try {
    return await readVersusRecord(userId);
  } catch (error) {
    // The record slot says it couldn't load; the cause goes to the server log.
    console.error(error);

    return "failed";
  }
}

/**
 * The signed-in player's versus record, for the Versus area's record slot:
 * null for a guest, "failed" when it couldn't be read.
 */
export async function loadVersusSlot(): Promise<
  VersusRecord | null | "failed"
> {
  const player = await getCurrentUser();

  return player ? loadRecord(player.id) : null;
}
