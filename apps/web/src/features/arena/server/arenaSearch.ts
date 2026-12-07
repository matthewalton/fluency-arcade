"use server";

import { listPacks } from "@fluency-arcade/core/packs/index";
import { and, eq, isNotNull, isNull, lt, ne } from "drizzle-orm";
import { z } from "zod";

import { makerPresence } from "@/features/versus/matchmaking";
import { seatPlayer } from "@/features/versus/server/versusSeats";

import { getDb } from "../../../server/db";
import { presentClients } from "../../../server/realtime";
import { arenaMatch } from "../../../server/schema";
import { arenaChannel, arenaClientId } from "../arena";
import { nearestRival } from "../arenaRules";
import { readArenaStanding } from "./arenaRatings";
import { loadMatch, type Match } from "./arenaReferee";
import { pingMatch } from "./arenaTurn";

/**
 * FIND OPPONENT (#418): matchmaking across every pack by Arena rating. The
 * searcher's waiting match is the row it waits in; a searcher near enough in
 * rating takes its PLAYER 2 seat in one conditional statement.
 */

const searchSchema = z.strictObject({
  packId: z.string().refine((id) => listPacks().some((p) => p.id === id)),
  /** The match this browser already waits in, on a retry. */
  waiting: z.uuid().nullable(),
});

/** Where a search stands: the match it waits in or was paired into, and whether a rival has sat. */
export interface ArenaSearch {
  matchId: string;
  paired: boolean;
  /** The player's Arena rating in their pack, and when they started searching (server clock, ms). */
  rating: number;
  since: number;
  /** The server's clock as it answered (ms), so the browser can read `since` on its own clock. */
  serverNow: number;
}

/** A search's answer before the server stamps its clock on it. */
type Found = Omit<ArenaSearch, "serverNow">;

/** Whether a waiting player is still there: on their match's channel (or still connecting). */
async function waiterPresent(row: Match, now: Date): Promise<boolean> {
  let present: Set<string> | null;

  try {
    present = await presentClients(arenaChannel(row.id));
  } catch {
    // Realtime can't say: the waiter isn't taken for gone, nor paired blind.
    return false;
  }

  return (
    row.searchSince != null &&
    makerPresence(
      row.searchSince,
      present,
      arenaClientId(row.id, "p1"),
      now,
    ) === "present"
  );
}

/** Takes PLAYER 2's seat if it is still free; false when another searcher was first. */
async function takeSeat(
  row: Match,
  me: { userId: string; packId: string; rating: number },
): Promise<boolean> {
  const taken = await getDb()
    .update(arenaMatch)
    .set({
      p2UserId: me.userId,
      p2PackId: me.packId,
      p2RatingBefore: me.rating,
      searchSince: null,
    })
    .where(
      and(
        eq(arenaMatch.id, row.id),
        isNull(arenaMatch.p2UserId),
        isNotNull(arenaMatch.searchSince),
      ),
    )
    .returning({ id: arenaMatch.id });

  return taken.length > 0;
}

/**
 * The waiting players `me` may meet, nearest in rating first: present, not
 * the same account, and (for a player already waiting) only those who began
 * waiting earlier, so two waiters never take each other's seats at once.
 */
async function rivalsFor(
  me: { userId: string; rating: number; since: Date },
  olderThan: Date | null,
  now: Date,
): Promise<Match[]> {
  const rows = await getDb()
    .select()
    .from(arenaMatch)
    .where(
      and(
        isNotNull(arenaMatch.searchSince),
        isNull(arenaMatch.p2UserId),
        ne(arenaMatch.p1UserId, me.userId),
        ...(olderThan ? [lt(arenaMatch.searchSince, olderThan)] : []),
      ),
    );
  const waiting = rows.flatMap((r) =>
    r.searchSince
      ? [{ row: r, rating: r.p1RatingBefore, since: r.searchSince }]
      : [],
  );
  const ordered: Match[] = [];
  let left = waiting;

  // Nearest first, each still within the window.
  for (;;) {
    const next = nearestRival(me, left, now);

    if (!next) {
      return ordered;
    }

    ordered.push(next.row);
    left = left.filter((w) => w !== next);
  }
}

/**
 * FIND OPPONENT's ask (`searchFor`), stamped with the server's clock. Null
 * for a guest or bad input.
 */
export async function findArenaRival(
  input: unknown,
): Promise<ArenaSearch | null> {
  const found = await searchFor(input);

  return found && { ...found, serverNow: Date.now() };
}

/**
 * Searches: pairs the player with the nearest waiting player in rating
 * (`nearestRival`), or keeps them waiting in a match of their own. A retry
 * (`waiting`) says whether someone has taken the seat, and moves the player
 * into an older waiter's match if one is now near enough. Null for a guest
 * or bad input.
 */
async function searchFor(input: unknown): Promise<Found | null> {
  const parsed = searchSchema.safeParse(input);
  const player = await seatPlayer();

  if (!parsed.success || !player) {
    return null;
  }

  const { packId, waiting } = parsed.data;
  const now = new Date();
  const { rating } = await readArenaStanding(player.userId, packId);
  const me = { userId: player.userId, packId, rating };
  const mine = waiting ? await loadMatch(waiting) : null;
  const stillMine =
    mine?.p1UserId === player.userId && mine.endedAt == null ? mine : null;

  if (stillMine?.p2UserId) {
    return {
      matchId: stillMine.id,
      paired: true,
      rating: stillMine.p1RatingBefore,
      since: (stillMine.searchSince ?? stillMine.createdAt).getTime(),
    };
  }

  const since = stillMine?.searchSince ?? now;
  const searcher = { ...me, since };

  for (const row of await rivalsFor(searcher, stillMine ? since : null, now)) {
    if (!(await waiterPresent(row, now))) {
      continue;
    }

    // A waiter moving on first leaves its own match, so nobody else takes that seat meanwhile.
    if (stillMine && !(await retire(stillMine.id))) {
      return searchAgain(stillMine.id, player.userId);
    }

    if (await takeSeat(row, me)) {
      await pingMatch(row.id);

      return { matchId: row.id, paired: true, rating, since: since.getTime() };
    }

    if (stillMine) {
      await reopen(stillMine.id, since);
    }
  }

  if (stillMine) {
    return {
      matchId: stillMine.id,
      paired: false,
      rating: stillMine.p1RatingBefore,
      since: since.getTime(),
    };
  }

  const made = await getDb()
    .insert(arenaMatch)
    .values({
      p1UserId: player.userId,
      p1PackId: packId,
      p1RatingBefore: rating,
      searchSince: now,
    })
    .returning({ id: arenaMatch.id });

  return {
    matchId: made[0].id,
    paired: false,
    rating,
    since: now.getTime(),
  };
}

/** Takes the player's own waiting match off the search, as it moves into an older one; false if a rival has already sat. */
async function retire(id: string): Promise<boolean> {
  const done = await getDb()
    .update(arenaMatch)
    .set({ searchSince: null, endedAt: new Date() })
    .where(and(eq(arenaMatch.id, id), isNull(arenaMatch.p2UserId)))
    .returning({ id: arenaMatch.id });

  return done.length > 0;
}

/** Puts the player's own match back on the search, when the older seat was taken first. */
async function reopen(id: string, since: Date): Promise<void> {
  await getDb()
    .update(arenaMatch)
    .set({ searchSince: since, endedAt: null })
    .where(eq(arenaMatch.id, id));
}

/** The player's match after a rival sat in it while they were moving on. */
async function searchAgain(id: string, userId: string): Promise<Found | null> {
  const match = await loadMatch(id);

  return match?.p1UserId === userId && match.p2UserId
    ? {
        matchId: id,
        paired: true,
        rating: match.p1RatingBefore,
        since: match.createdAt.getTime(),
      }
    : null;
}
