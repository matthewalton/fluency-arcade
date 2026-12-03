import { desc, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { type VersusRecord, versusRecordOf } from "@/lib/versusRecord";

import { getDb } from "../db";
import { user, versusMatch } from "../schema";
import { getCurrentUser } from "./user";

import "server-only";

/**
 * An account's versus record. Rivals are named by their account's current
 * name. Reads every match the account played: a few hundred short rows at
 * most for one player. Not cached: a match is recorded by the room's poll,
 * outside any server action, so no tag could refresh it.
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

/** The signed-in player's versus record, for the Versus area's record slot; null for a guest. */
export async function loadVersusSlot(): Promise<VersusRecord | null> {
  const player = await getCurrentUser();

  return player ? readVersusRecord(player.id) : null;
}
