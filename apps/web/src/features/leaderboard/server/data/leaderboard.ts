import type { GauntletMode } from "@fluency-arcade/core/features/gauntlet/gauntlet";
import {
  type Board,
  type BoardEntry,
  type Period,
  type Place,
  rankBoard,
  yourRow,
} from "@fluency-arcade/core/features/leaderboard/leaderboard";
import { weekStart } from "@fluency-arcade/core/features/leaderboard/week";
import { cacheLife, cacheTag } from "next/cache";

import { shownPackId } from "@/features/language/packCookie";

import { getCurrentUser } from "../../../../server/data/user";
import { getDb } from "../../../../server/db";
import { GAUNTLET_TAG } from "../../../gauntlet/server/data/gauntlet";
import { readNow } from "../../../hub/server/data/hub";
import { readChosenPack } from "../../../language/server/chosenPack";
import { placeQuery, topRunsQuery } from "../leaderboardQueries";

import "server-only";

/** Every board for the chosen pack, by mode and period. */
export type Leaderboards = {
  boards: Record<GauntletMode, Record<Period, Board>>;
  /** The server's clock (ms) as it rendered: THIS WEEK's countdown. */
  now: number;
};

/**
 * A board's top 10, ranked. Public, the same for every viewer: one copy on
 * the server serves everyone for a minute, and a saved run (`GAUNTLET_TAG`)
 * refreshes it, so a new best shows in the list as soon as in your row.
 */
async function readTop(
  packId: string,
  mode: GauntletMode,
  since: string | null,
): Promise<BoardEntry[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(GAUNTLET_TAG);

  const rows = await topRunsQuery(getDb(), packId, mode, since);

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

  const rows = await placeQuery(getDb(), userId, packId, mode, since);

  return rows.at(0) ?? null;
}

/** The viewer of a board as the reads need it: their account id, and the username their row shows. */
export type Account = { id: string; username: string };

/** Every board of a pack at `now` (ms): each mode's THIS WEEK and ALL TIME, with the viewer's row on each; `account` null for a guest. */
export async function readLeaderboards(
  account: Account | null,
  packId: string,
  now: number,
): Promise<Leaderboards> {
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

/** Every board for the chosen pack, as the signed-in player or a guest sees it. */
export async function loadLeaderboards(): Promise<Leaderboards> {
  const [chosen, account, now] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
    readNow(),
  ]);

  return readLeaderboards(account, shownPackId(chosen), now);
}
