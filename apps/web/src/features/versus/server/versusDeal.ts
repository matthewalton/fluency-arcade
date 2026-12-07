import { COUNTDOWN_MS, VERSUS } from "@fluency-arcade/core/config/game";
import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import { boardWinner } from "@fluency-arcade/core/features/versus/versusPairs";
import {
  roundDeadline,
  roundFuseMs,
} from "@fluency-arcade/core/features/versus/versusRounds";
import { and, asc, eq, isNull, type SQL, sql } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { versusRound } from "../../../server/schema";
import { logDeadline } from "./versusHistory";
import { endRace } from "./versusRace";
import {
  dealtWith,
  endsAtDeadline,
  leftOf,
  matchOver,
  type Room,
  type RoundRow,
  scoreOf,
} from "./versusRules";

import "server-only";

/**
 * Dealing a room's rounds: the first once PLAYER 2 is in, then each next one
 * after the last is decided or runs out of time (ADR 0012).
 */

/** Each seat's pairs column still holds as many pairs as read: claims only append, so nobody claimed since. */
export const stillHolds = (claims: Record<Seat, readonly string[]>): SQL =>
  sql`coalesce(cardinality(${versusRound.p1Pairs}), 0) = ${claims.p1.length} and coalesce(cardinality(${versusRound.p2Pairs}), 0) = ${claims.p2.length}`;

export const loadRounds = (roomId: string) =>
  getDb()
    .select()
    .from(versusRound)
    .where(eq(versusRound.roomId, roomId))
    .orderBy(asc(versusRound.n));

/** Round `n` as stored, dealt from the room's draw and settings. `startsAt` is when its prompt shows. */
export function roundRow(
  room: Pick<Room, "id" | "draw" | "minigame" | "direction">,
  n: number,
  startsAt: Date,
  heartsBroken: number,
) {
  const fuseMs = roundFuseMs(room.minigame, heartsBroken);

  return {
    roomId: room.id,
    n,
    promptId: room.draw[n - 1],
    ...dealtWith(room),
    fuseMs,
    startsAt,
    deadline: new Date(
      roundDeadline(room.minigame, startsAt.getTime(), fuseMs),
    ),
  };
}

/** Starts round `n`, unless it already exists. */
async function dealRound(
  room: Room,
  n: number,
  startsAt: Date,
  heartsBroken: number,
) {
  if (n > room.draw.length) {
    return;
  }

  await getDb()
    .insert(versusRound)
    .values(roundRow(room, n, startsAt, heartsBroken))
    .onConflictDoNothing();
}

/** Deals the first round once PLAYER 2 is in: the joined card shows, then the countdown runs. */
export function dealFirstRound(room: Room, now: Date) {
  return dealRound(
    room,
    1,
    new Date(now.getTime() + VERSUS.getReadyMs + COUNTDOWN_MS),
    0,
  );
}

/**
 * Brings the room up to date: an open round past its deadline ends with
 * nobody right (on a Matching pairs board, the seat with more pairs takes
 * it; a Typing race goes to more words right), and a decided round is
 * followed by the next one, unless the match is over. Safe to run any
 * number of times, from either player. Returns the round it ended at its
 * deadline, if this call is the one that ended it.
 */
export async function advance(room: Room, now: Date): Promise<RoundRow | null> {
  const db = getDb();
  let rounds = await loadRounds(room.id);
  const last = rounds.at(-1);

  if (!last) {
    return null;
  }

  let ended: RoundRow | null = null;

  if (endsAtDeadline(room, last, now) && last.minigame === "typing-race") {
    ended = (await endRace(room, last)) ? last : null;
    rounds = await loadRounds(room.id);
  } else if (endsAtDeadline(room, last, now)) {
    const claims = { p1: last.p1Pairs ?? [], p2: last.p2Pairs ?? [] };

    // Only if no pair was claimed since the read: a claim sent just in time may still land first.
    const timedOut = await db
      .update(versusRound)
      .set({
        outcome: "timeout",
        winner: boardWinner(claims),
        resolvedAt: last.deadline,
      })
      .where(
        and(
          eq(versusRound.roomId, room.id),
          eq(versusRound.n, last.n),
          isNull(versusRound.outcome),
          stillHolds(claims),
        ),
      )
      .returning();
    const landed = timedOut.at(0);

    if (landed) {
      logDeadline(room, landed);
    }

    ended = landed ? last : null;
    rounds = await loadRounds(room.id);
  }

  const latest = rounds.at(-1);

  if (
    !latest?.outcome ||
    leftOf(room).length > 0 ||
    matchOver(scoreOf(rounds))
  ) {
    return ended;
  }

  const resolvedAt = latest.resolvedAt ?? now;
  // If the next prompt is late being dealt, it still gets its full pause from now.
  const startsAt =
    Math.max(resolvedAt.getTime(), now.getTime() - VERSUS.roundPauseMs / 2) +
    VERSUS.roundPauseMs;
  const broken = rounds.filter((r) => r.winner).length;

  await dealRound(room, latest.n + 1, new Date(startsAt), broken);

  return ended;
}
