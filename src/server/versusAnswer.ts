import { and, eq, gt, isNull, lte, sql } from "drizzle-orm";

import type { OwnPairs, Seat } from "@/game/versus";
import { boardAnswer, lockedKeys } from "@/game/versusPairs";
import { isRightAnswer } from "@/game/versusRounds";
import { loadPack } from "@/packs";

import { getDb } from "./db";
import { versusRound } from "./schema";
import { loadRounds } from "./versusDeal";
import { leftOf, rankOf, type Room, roundFor } from "./versusRules";

import "server-only";

/** A timestamp for raw SQL on our `timestamp` (UTC, no time zone) columns. */
const utc = (d: Date) =>
  sql`(${d.toISOString()}::timestamptz at time zone 'UTC')`;

/**
 * Judging answers in a versus room (ADR 0012). Each decision is one
 * conditional UPDATE on the round, so whichever request the database runs
 * first wins and a repeat changes nothing.
 */

/**
 * Checks a player's answer and, if it decides the round, decides it: the
 * first right answer wins it. On a Matching pairs board each pair is its own
 * answer: a right one is locked in for this seat, and the pair that clears
 * the board wins it. A wrong answer (or pair) puts the seat out of the round,
 * and the round ends once both are out. Returns whether anything changed.
 */
export async function answer(
  room: Room,
  seat: Seat,
  n: number,
  given: string,
  now: Date,
): Promise<boolean> {
  if (leftOf(room).length > 0) {
    return false;
  }

  const db = getDb();
  const row = (
    await db
      .select()
      .from(versusRound)
      .where(and(eq(versusRound.roomId, room.id), eq(versusRound.n, n)))
  ).at(0);

  if (!row || row.outcome) {
    return false;
  }

  const pack = await loadPack(room.packId);
  const round = roundFor(pack, room, row);
  const p1 = seat === "p1";
  const mine = p1 ? versusRound.p1Given : versusRound.p2Given;
  const theirs = p1 ? versusRound.p2Given : versusRound.p1Given;
  const open = and(
    eq(versusRound.roomId, room.id),
    eq(versusRound.n, n),
    isNull(versusRound.outcome),
    isNull(mine),
    lte(versusRound.startsAt, now),
    gt(versusRound.deadline, now),
  );
  const onBoard = boardAnswer(round, rankOf(room, n), given);
  const update = db.update(versusRound);

  if (onBoard?.kind === "lock") {
    const { itemId, clearAt } = onBoard;
    const pairs = p1 ? versusRound.p1Pairs : versusRound.p2Pairs;
    const locked = sql`coalesce(${pairs}, '{}'::text[])`;
    // Counted in the UPDATE, so two pairs sent at once can't both miss the clear.
    const clears = sql`cardinality(${locked}) + 1 >= ${clearAt}`;
    const changed = await update
      .set({
        [p1 ? "p1Pairs" : "p2Pairs"]: sql`array_append(${locked}, ${itemId})`,
        outcome: sql`case when ${clears} then 'correct' end`,
        winner: sql`case when ${clears} then ${seat} end`,
        resolvedAt: sql`case when ${clears} then ${utc(now)} end`,
      })
      .where(and(open, sql`not (${itemId} = any(${locked}))`))
      .returning({ n: versusRound.n });

    return changed.length > 0;
  }

  const right = !onBoard && isRightAnswer(pack, round, given);
  const givenKey = p1 ? "p1Given" : "p2Given";
  const changed = await update
    .set(
      right
        ? {
            [givenKey]: given,
            outcome: "correct",
            winner: seat,
            resolvedAt: now,
          }
        : {
            [givenKey]: given,
            // Both wrong: nobody is left to answer, so the round ends now.
            outcome: sql`case when ${theirs} is not null then 'wrong' end`,
            resolvedAt: sql`case when ${theirs} is not null then ${utc(now)} end`,
          },
    )
    .where(open)
    .returning({ n: versusRound.n });

  return changed.length > 0;
}

/**
 * This seat's own pairs locked in on the newest two rounds that are Matching
 * pairs boards (the board just ended stays on screen while the next is
 * dealt): for its browser only, never in the snapshot both get.
 */
export async function ownPairsOf(room: Room, seat: Seat): Promise<OwnPairs[]> {
  // Most rooms never deal a board. A room's game only changes at game over, when no board shows.
  if (room.minigame !== "matching-pairs") {
    return [];
  }

  const rows = (await loadRounds(room.id)).slice(-2);
  const pack = await loadPack(room.packId);

  return rows.flatMap((row) =>
    roundFor(pack, room, row).board
      ? [
          {
            match: room.match,
            n: row.n,
            keys: lockedKeys(
              rankOf(room, row.n),
              (seat === "p1" ? row.p1Pairs : row.p2Pairs) ?? [],
            ),
          },
        ]
      : [],
  );
}
