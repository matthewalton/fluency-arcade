/**
 * The leaderboard queries: each account's best Gauntlet run on a board, the
 * top 10, and the viewer's place. Built on a database passed in, so
 * `node --test` can check their SQL on Drizzle's mock database.
 */
import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import { and, asc, count, desc, eq, gt, gte, isNotNull } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";

import * as schema from "../../../server/schema.ts";

type Db = NeonHttpDatabase<typeof schema>;

const { gauntletRun, user } = schema;

/** How many best runs a board lists. */
const TOP = 10;

/**
 * Each named account's best run in a pack and mode, since `since` (an ISO
 * time) or ever: its highest run, and when it first reached it, so ties go
 * to who got there first. An account without a username is left out of the
 * top 10 and of everyone's rank alike.
 */
function bestRuns(
  db: Db,
  packId: string,
  mode: GauntletMode,
  since: string | null,
) {
  return db.$with("best").as(
    db
      .selectDistinctOn([gauntletRun.userId], {
        userId: gauntletRun.userId,
        username: user.username,
        rounds: gauntletRun.rounds,
        reachedAt: gauntletRun.finishedAt,
      })
      .from(gauntletRun)
      .innerJoin(user, eq(user.id, gauntletRun.userId))
      .where(
        and(
          eq(gauntletRun.packId, packId),
          eq(gauntletRun.mode, mode),
          isNotNull(user.username),
          since === null
            ? undefined
            : gte(gauntletRun.finishedAt, new Date(since)),
        ),
      )
      .orderBy(
        gauntletRun.userId,
        desc(gauntletRun.rounds),
        asc(gauntletRun.finishedAt),
      ),
  );
}

/** A board's top 10 best runs, best first, ties in the order they were reached. */
export function topRunsQuery(
  db: Db,
  packId: string,
  mode: GauntletMode,
  since: string | null,
) {
  const best = bestRuns(db, packId, mode, since);

  return db
    .with(best)
    .select({ username: best.username, rounds: best.rounds })
    .from(best)
    .orderBy(desc(best.rounds), asc(best.reachedAt))
    .limit(TOP);
}

/** The account's best run on a board and how many accounts have a better one; no row with no run there. */
export function placeQuery(
  db: Db,
  userId: string,
  packId: string,
  mode: GauntletMode,
  since: string | null,
) {
  const best = bestRuns(db, packId, mode, since);
  const mine = db
    .$with("mine")
    .as(
      db
        .select({ rounds: best.rounds })
        .from(best)
        .where(eq(best.userId, userId)),
    );
  const ahead = db
    .$with("ahead")
    .as(db.select({ rounds: best.rounds }).from(best));

  return db
    .with(best, mine, ahead)
    .select({ rounds: mine.rounds, ahead: count(ahead.rounds) })
    .from(mine)
    .leftJoin(ahead, gt(ahead.rounds, mine.rounds))
    .groupBy(mine.rounds);
}
