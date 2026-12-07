import { ARENA } from "@fluency-arcade/core/config/game";
import { and, eq, sql } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { arenaRating } from "../../../server/schema";

import "server-only";

/** An account's Arena rating in a pack and the Arena matches it has finished there. */
export interface ArenaStanding {
  rating: number;
  matches: number;
}

/** An account's Arena standing in a pack; `ARENA.startRating` and none played before its first match there. */
export async function readArenaStanding(
  userId: string,
  packId: string,
): Promise<ArenaStanding> {
  const rows = await getDb()
    .select({ rating: arenaRating.rating, matches: arenaRating.matches })
    .from(arenaRating)
    .where(and(eq(arenaRating.userId, userId), eq(arenaRating.packId, packId)));

  return rows.at(0) ?? { rating: ARENA.startRating, matches: 0 };
}

/** The write for a finished match: the account's new rating in the pack, one more match played. A query for a batch. */
export function arenaRatingWrite(
  userId: string,
  packId: string,
  rating: number,
) {
  return getDb()
    .insert(arenaRating)
    .values({ userId, packId, rating, matches: 1 })
    .onConflictDoUpdate({
      target: [arenaRating.userId, arenaRating.packId],
      set: {
        rating,
        matches: sql`${arenaRating.matches} + 1`,
        updatedAt: sql`now()`,
      },
    });
}
