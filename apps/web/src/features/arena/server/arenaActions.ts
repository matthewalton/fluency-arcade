"use server";

import { randomUUID } from "node:crypto";

import { ARENA } from "@fluency-arcade/core/config/game";
import type { RealtimeGrant } from "@fluency-arcade/core/lib/realtime";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import { seatPlayer } from "@/features/versus/server/versusSeats";

import { getDb } from "../../../server/db";
import { listenGrant } from "../../../server/realtime";
import { arenaMatch, arenaRound } from "../../../server/schema";
import { arenaChannel, arenaClientId, type ArenaView } from "../arena";
import { arenaRound as roundOf, judgeArena } from "../arenaRound";
import { endMatch } from "./arenaEnd";
import { readArenaStanding } from "./arenaRatings";
import {
  arenaRank,
  loadMatch,
  loadRounds,
  type Match,
  seatPlayerOf,
} from "./arenaReferee";
import { seatOfUser } from "./arenaRows";
import { advancedView, pingMatch } from "./arenaTurn";
import { viewOf } from "./arenaView";

/**
 * The Arena match's actions (#418): every one checks the session's account
 * holds a seat, and is safe to repeat. Reading the match is the route
 * handler's (`/api/arena/[id]`), so a poll never queues behind an answer.
 */

const matchId = z.uuid();

/** The match and the session's seat in it; null for a guest, an unknown match or one the account isn't in. */
async function mySeat(id: unknown) {
  const parsed = matchId.safeParse(id);
  const player = await seatPlayer();

  if (!parsed.success || !player) {
    return null;
  }

  const match = await loadMatch(parsed.data);
  const seat = match && seatOfUser(match, player.userId);

  return match && seat ? { match, seat } : null;
}

const answerSchema = z.strictObject({
  matchId,
  n: z.number().int().min(1),
  given: z.string().min(1).max(200),
  listens: z.boolean(),
});

/**
 * One answer to the player's open challenge `n`: judged by the server once,
 * in one statement while it is open (and, on a matching board, while its
 * claimed pairs are as read). Too late, too early, or already decided
 * changes nothing. Returns the player's view after it.
 */
export async function arenaAnswer(input: unknown): Promise<ArenaView | null> {
  const parsed = answerSchema.safeParse(input);
  const found = parsed.success ? await mySeat(parsed.data.matchId) : null;

  if (!parsed.success || !found) {
    return null;
  }

  const { n, given, listens } = parsed.data;
  const { match, seat } = found;
  const now = new Date();
  const rows = await loadRounds(match.id);
  const row = rows.find((r) => r.seat === seat && r.n === n);
  const inTime =
    row != null &&
    now >= row.startsAt &&
    now.getTime() <= row.deadline.getTime() + ARENA.graceMs;
  const player = seatPlayerOf(match, seat);

  if (row && player && inTime && !row.outcome && !match.endedAt) {
    const pack = await loadPack(player.packId);
    const rank = arenaRank(match.id, seat, n);
    const judged = judgeArena(
      pack,
      roundOf(pack, row, rank),
      rank,
      given,
      row.pairs ?? [],
    );

    if (judged) {
      const decided = await getDb()
        .update(arenaRound)
        .set({
          ...(judged.claimed && { pairs: judged.claimed }),
          ...(judged.outcome && {
            outcome: judged.outcome,
            given,
            resolvedAt: now,
          }),
        })
        .where(
          and(
            eq(arenaRound.matchId, match.id),
            eq(arenaRound.seat, seat),
            eq(arenaRound.n, n),
            isNull(arenaRound.outcome),
            // Pairs are only ever added, so their count says they are as read.
            sql`coalesce(cardinality(${arenaRound.pairs}), 0) = ${(row.pairs ?? []).length}`,
          ),
        )
        .returning({ outcome: arenaRound.outcome });

      // A heart broke, or charge moved and an attack may have gone or been cancelled: the rival's screen shows it.
      if (decided.at(0)?.outcome) {
        await pingMatch(match.id);
      }
    }
  }

  return advancedView(match, seat, listens, now);
}

/**
 * Leaves: a search is cancelled; a match on is lost (and its rating change
 * with it, #418's Decisions). Leaving a match already over changes nothing.
 */
export async function arenaLeave(id: unknown): Promise<void> {
  const found = await mySeat(id);

  if (!found) {
    return;
  }

  const { match, seat } = found;
  const now = new Date();

  if (!seatPlayerOf(match, "p2")) {
    await getDb()
      .update(arenaMatch)
      .set({ searchSince: null, endedAt: now })
      .where(and(eq(arenaMatch.id, match.id), isNull(arenaMatch.p2UserId)));

    return;
  }

  if (
    !match.endedAt &&
    (await endMatch(
      match,
      await loadRounds(match.id),
      { loser: seat, reason: "left" },
      now,
    ))
  ) {
    await pingMatch(match.id);
  }
}

/** A rematch with the same rival: both players' ratings as they stand now, PLAYER 1 and 2 as before. */
async function startRematch(match: Match, id: string): Promise<void> {
  const p1 = seatPlayerOf(match, "p1");
  const p2 = seatPlayerOf(match, "p2");

  if (!p1?.userId || !p2?.userId) {
    return;
  }

  const [s1, s2] = await Promise.all([
    readArenaStanding(p1.userId, p1.packId),
    readArenaStanding(p2.userId, p2.packId),
  ]);

  await getDb()
    .insert(arenaMatch)
    .values({
      id,
      p1UserId: p1.userId,
      p1PackId: p1.packId,
      p1RatingBefore: s1.rating,
      p2UserId: p2.userId,
      p2PackId: p2.packId,
      p2RatingBefore: s2.rating,
    })
    .onConflictDoNothing();
}

/**
 * REMATCH: marks the player's press once the match is over; once both have
 * pressed, one conditional statement names the new match, and only the
 * request that named it starts it. Returns the player's view after it.
 */
export async function arenaRematch(id: unknown): Promise<ArenaView | null> {
  const found = await mySeat(id);

  if (!found?.match.endedAt) {
    return null;
  }

  const { seat } = found;
  const db = getDb();
  const pressed = seat === "p1" ? arenaMatch.p1Rematch : arenaMatch.p2Rematch;

  await db
    .update(arenaMatch)
    .set(seat === "p1" ? { p1Rematch: true } : { p2Rematch: true })
    .where(and(eq(arenaMatch.id, found.match.id), eq(pressed, false)));

  const rematchId = randomUUID();
  const named = await db
    .update(arenaMatch)
    .set({ rematchId })
    .where(
      and(
        eq(arenaMatch.id, found.match.id),
        isNull(arenaMatch.rematchId),
        eq(arenaMatch.p1Rematch, true),
        eq(arenaMatch.p2Rematch, true),
        isNotNull(arenaMatch.endedAt),
      ),
    )
    .returning();
  const after = named.at(0);

  if (after) {
    await startRematch(after, rematchId);
  }

  await pingMatch(found.match.id);

  const match = (await loadMatch(found.match.id)) ?? found.match;

  return viewOf(match, await loadRounds(match.id), seat);
}

/** What the player's browser needs to listen and be present on its match's channel, searching or playing. */
export async function arenaListen(id: unknown): Promise<RealtimeGrant | null> {
  const found = await mySeat(id);

  return found
    ? listenGrant(
        arenaChannel(found.match.id),
        arenaClientId(found.match.id, found.seat),
      )
    : null;
}
