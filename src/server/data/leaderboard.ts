import { and, asc, count, desc, eq, gt, gte, isNotNull } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import type { GauntletMode } from "@/game/gauntlet";
import {
  type Board,
  type Period,
  type Place,
  rankBoard,
  yourRow,
} from "@/lib/leaderboard";
import { shownPackId } from "@/lib/packCookie";
import { weekStart } from "@/lib/week";

import { readChosenPack } from "../chosenPack";
import { getDb } from "../db";
import { gauntletRun, user } from "../schema";
import { GAUNTLET_TAG } from "./gauntlet";
import { readNow } from "./hub";
import { getCurrentUser } from "./user";

import "server-only";

/** How many best runs a board lists. */
const TOP = 10;

/** Every board for the chosen pack, by mode and period. */
export type Leaderboards = {
  boards: Record<GauntletMode, Record<Period, Board>>;
  /** The server's clock (ms) as it rendered: THIS WEEK's countdown. */
  now: number;
};

/**
 * Each account's best run in a pack and mode, since `since` (an ISO time) or
 * ever: its highest run, and when it first reached it, so ties go to who got
 * there first.
 */
function bestRuns(packId: string, mode: GauntletMode, since: string | null) {
  const db = getDb();

  return db.$with("best").as(
    db
      .selectDistinctOn([gauntletRun.userId], {
        userId: gauntletRun.userId,
        rounds: gauntletRun.rounds,
        reachedAt: gauntletRun.finishedAt,
      })
      .from(gauntletRun)
      .where(
        and(
          eq(gauntletRun.packId, packId),
          eq(gauntletRun.mode, mode),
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

/**
 * A board's top 10, ranked. Public, the same for every viewer, so one copy
 * on the server serves everyone for a minute.
 */
async function readTop(
  packId: string,
  mode: GauntletMode,
  since: string | null,
) {
  "use cache";
  cacheLife("minutes");

  const best = bestRuns(packId, mode, since);
  const rows = await getDb()
    .with(best)
    .select({ username: user.username, rounds: best.rounds })
    .from(best)
    .innerJoin(user, eq(user.id, best.userId))
    .where(isNotNull(user.username))
    .orderBy(desc(best.rounds), asc(best.reachedAt))
    .limit(TOP);

  return rankBoard(
    rows.flatMap((r) =>
      r.username === null ? [] : [{ username: r.username, rounds: r.rounds }],
    ),
  );
}

/**
 * The account's best run on a board and how many accounts beat it; null
 * with no run there. Private, until a run saved updates `GAUNTLET_TAG`.
 */
async function readPlace(
  userId: string,
  packId: string,
  mode: GauntletMode,
  since: string | null,
): Promise<Place | null> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(GAUNTLET_TAG);

  const best = bestRuns(packId, mode, since);
  const db = getDb();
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
  const rows = await db
    .with(best, mine, ahead)
    .select({ rounds: mine.rounds, ahead: count(ahead.rounds) })
    .from(mine)
    .leftJoin(ahead, gt(ahead.rounds, mine.rounds))
    .groupBy(mine.rounds);

  return rows.at(0) ?? null;
}

/** Every board for the chosen pack: each mode's THIS WEEK and ALL TIME, with the viewer's row on each. */
export async function loadLeaderboards(): Promise<Leaderboards> {
  const [chosen, account, now] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
    readNow(),
  ]);
  const packId = shownPackId(chosen);
  const since = { week: weekStart(new Date(now)).toISOString(), all: null };

  const board = async (mode: GauntletMode, period: Period): Promise<Board> => {
    const [top, place] = await Promise.all([
      readTop(packId, mode, since[period]),
      account ? readPlace(account.id, packId, mode, since[period]) : null,
    ]);

    return { top, you: yourRow(account?.username ?? null, place) };
  };
  const modeBoards = async (mode: GauntletMode) => {
    const [week, all] = await Promise.all([
      board(mode, "week"),
      board(mode, "all"),
    ]);

    return { week, all };
  };
  const [normal, ultra] = await Promise.all([
    modeBoards("normal"),
    modeBoards("ultra"),
  ]);

  return { boards: { normal, ultra }, now };
}
