import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import {
  claimPair,
  judgePair,
  lockoutUntil,
} from "@fluency-arcade/core/features/versus/versusPairs";
import { isRightAnswer } from "@fluency-arcade/core/features/versus/versusRounds";
import type { Round } from "@fluency-arcade/core/game/types";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { and, eq, gt, isNull, lt, lte, or, sql } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { versusRound } from "../../../server/schema";
import { stillHolds } from "./versusDeal";
import { logRounds } from "./versusHistory";
import { answerLog, pairLog } from "./versusRoundLog";
import {
  leftOf,
  rankOf,
  type Room,
  roundFor,
  type RoundRow,
} from "./versusRules";

import "server-only";

/** A timestamp for raw SQL on our `timestamp` (UTC, no time zone) columns. */
const utc = (d: Date) =>
  sql`(${d.toISOString()}::timestamptz at time zone 'UTC')`;

/**
 * Judging answers in a versus room (ADR 0012). Each decision is one
 * conditional UPDATE on the round, so whichever request the database runs
 * first wins and a repeat changes nothing.
 */

export const loadRow = async (room: Room, n: number) =>
  (
    await getDb()
      .select()
      .from(versusRound)
      .where(and(eq(versusRound.roomId, room.id), eq(versusRound.n, n)))
  ).at(0);

/** Round `n` while answers count: undecided, started and before its deadline. */
export const openAt = (room: Room, n: number, now: Date) =>
  and(
    eq(versusRound.roomId, room.id),
    eq(versusRound.n, n),
    isNull(versusRound.outcome),
    lte(versusRound.startsAt, now),
    gt(versusRound.deadline, now),
  );

/**
 * Checks a player's answer and, if it decides the round, decides it: the
 * first right answer wins it, and a wrong one puts the seat out of the round,
 * which ends once both are out. A Matching pairs board is played as
 * `answerOnBoard`. Returns whether anything changed.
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

  const row = await loadRow(room, n);

  if (!row || row.outcome) {
    return false;
  }

  const pack = await loadPack(room.packId);
  const round = roundFor(pack, room, row);

  if (round.board) {
    return answerOnBoard(room, seat, row, round, given, now);
  }

  const p1 = seat === "p1";
  const mine = p1 ? versusRound.p1Given : versusRound.p2Given;
  const theirs = p1 ? versusRound.p2Given : versusRound.p1Given;
  const right = isRightAnswer(pack, round, given);
  const givenKey = p1 ? "p1Given" : "p2Given";
  const changed = await getDb()
    .update(versusRound)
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
    .where(and(openAt(room, n, now), isNull(mine)))
    .returning();
  const landed = changed.at(0);

  if (!landed) {
    return false;
  }

  logRounds(room, landed, answerLog(landed, round, seat, now));

  return true;
}

/**
 * A pair on a shared Matching pairs board. A wrong pair holds the seat off
 * the board for a moment (its answer column keeps when the lockout ends). A
 * right pair is claimed by whoever's claim the database runs first: each
 * UPDATE only lands if neither seat's pairs changed since they were read, so
 * a claim that lost the race reads again and finds the tiles taken. The
 * claim that gives a seat enough pairs, or claims the last, ends the board.
 */
async function answerOnBoard(
  room: Room,
  seat: Seat,
  first: RoundRow,
  round: Round,
  given: string,
  now: Date,
): Promise<boolean> {
  const db = getDb();
  const mine = seat === "p1" ? versusRound.p1Given : versusRound.p2Given;
  const givenKey = seat === "p1" ? "p1Given" : "p2Given";
  // Lockout ends are ISO times, which compare as text.
  const open = and(
    openAt(room, first.n, now),
    or(isNull(mine), lt(mine, now.toISOString())),
  );
  const rank = rankOf(room, first.n);
  const itemId = judgePair(round, rank, given);
  const logPair = (claimed: string | null) =>
    logRounds(
      room,
      first,
      pairLog(round, rank, seat, given, claimed, first, now),
    );

  if (!itemId) {
    const changed = await db
      .update(versusRound)
      .set({ [givenKey]: lockoutUntil(now) })
      .where(open)
      .returning({ n: versusRound.n });

    if (changed.length === 0) {
      return false;
    }

    logPair(null);

    return true;
  }

  // Each lost race means the other seat claimed a pair, so a board's pairs bound the tries.
  const pairs = round.board?.pairs.length ?? 0;
  let row: RoundRow | undefined = first;

  for (let tries = 0; tries < pairs && row; tries++) {
    const claims = { p1: row.p1Pairs ?? [], p2: row.p2Pairs ?? [] };
    const claim = claimPair(claims, seat, itemId, pairs);

    if (!claim || row.outcome) {
      return false;
    }

    const changed = await db
      .update(versusRound)
      .set({
        p1Pairs: [...claim.claims.p1],
        p2Pairs: [...claim.claims.p2],
        ...(claim.ended && {
          outcome: "correct",
          winner: claim.winner,
          resolvedAt: now,
        }),
      })
      .where(and(open, stillHolds(claims)))
      .returning({ n: versusRound.n });

    if (changed.length > 0) {
      logPair(itemId);

      return true;
    }

    row = await loadRow(room, first.n);
  }

  return false;
}
