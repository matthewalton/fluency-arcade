import { VERSUS_RATING } from "@fluency-arcade/core/config/game";
import { and, eq, inArray, sql } from "drizzle-orm";

import { ratingsAfter, type Standing } from "@/features/versus/versusRating";
import type { MatchRow } from "@/features/versus/versusRecord";

import { getDb } from "../../../server/db";
import { versusMatch, versusRating } from "../../../server/schema";

import "server-only";

/**
 * The Versus rating's database side (#398): reading standings, and rating a
 * match as it is recorded. The rules are in `versusRating.ts`.
 */

/** The accounts' standings in a pack; an account with no row is missing (at the start rating). */
async function standingsIn(
  packId: string,
  userIds: readonly string[],
): Promise<Map<string, Standing>> {
  if (userIds.length === 0) {
    return new Map();
  }

  const rows = await getDb()
    .select({
      userId: versusRating.userId,
      rating: versusRating.rating,
      matches: versusRating.matches,
    })
    .from(versusRating)
    .where(
      and(
        eq(versusRating.packId, packId),
        inArray(versusRating.userId, [...userIds]),
      ),
    );

  return new Map(rows.map(({ userId, ...s }) => [userId, s]));
}

/** An account's rating in a pack: the start rating before its first rated match there. */
export async function ratingOf(packId: string, userId: string) {
  return (
    (await standingsIn(packId, [userId])).get(userId)?.rating ??
    VERSUS_RATING.start
  );
}

/**
 * Records a rated match and moves both accounts' ratings in the pack, in one
 * statement: the ratings are written only if this statement wrote the match
 * row, so a match repeated by both browsers' catch-ups is rated once. The
 * new ratings are worked out from the standings read just before; an
 * account can't finish two matchmade matches in a pack at the same moment.
 */
export async function recordRated(packId: string, row: MatchRow) {
  const db = getDb();
  const insert = db.insert(versusMatch).values(row).onConflictDoNothing();
  const accounts = [row.p1UserId, row.p2UserId].filter((id) => id != null);
  const rated = ratingsAfter(
    {
      p1UserId: row.p1UserId ?? null,
      p2UserId: row.p2UserId ?? null,
      winner: row.winner ?? null,
    },
    await standingsIn(packId, accounts),
  );

  if (rated.length === 0) {
    await insert;

    return;
  }

  const recorded = db
    .$with("recorded")
    .as(insert.returning({ roomId: versusMatch.roomId }));
  const values = sql.join(
    rated.map(
      (r) =>
        sql`(${r.userId}, ${packId}, ${r.rating}::integer, ${r.matches}::integer, now())`,
    ),
    sql`, `,
  );

  await db
    .with(recorded)
    .insert(versusRating)
    .select(
      () =>
        sql`select * from (values ${values}) as v where exists (select 1 from ${recorded})`,
    )
    .onConflictDoUpdate({
      target: [versusRating.userId, versusRating.packId],
      set: {
        rating: sql`excluded.rating`,
        matches: sql`excluded.matches`,
      },
    });
}
