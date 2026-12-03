import { and, asc, eq, isNull } from "drizzle-orm";

import { COUNTDOWN_MS, VERSUS } from "@/config/game";
import { roundDeadline, roundFuseMs } from "@/game/versusRounds";

import { getDb } from "./db";
import { versusRound } from "./schema";
import {
  dealtWith,
  heartsOf,
  heartsWinner,
  leftOf,
  type Room,
} from "./versusRules";

import "server-only";

/**
 * Dealing a room's rounds: the first once PLAYER 2 is in, then each next one
 * after the last is decided or runs out of time (ADR 0012).
 */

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
 * nobody right, and a decided round is followed by the next one, unless a
 * player is out of hearts. Safe to run any number of times, from either player.
 */
export async function advance(room: Room, now: Date): Promise<void> {
  const db = getDb();
  let rounds = await loadRounds(room.id);
  const last = rounds.at(-1);

  if (!last) {
    return;
  }

  if (!last.outcome && last.deadline <= now) {
    await db
      .update(versusRound)
      .set({ outcome: "timeout", resolvedAt: last.deadline })
      .where(
        and(
          eq(versusRound.roomId, room.id),
          eq(versusRound.n, last.n),
          isNull(versusRound.outcome),
        ),
      );
    rounds = await loadRounds(room.id);
  }

  const latest = rounds.at(-1);

  if (
    !latest?.outcome ||
    leftOf(room).length > 0 ||
    heartsWinner(heartsOf(rounds))
  ) {
    return;
  }

  const resolvedAt = latest.resolvedAt ?? now;
  // If the next prompt is late being dealt, it still gets its full pause from now.
  const startsAt =
    Math.max(resolvedAt.getTime(), now.getTime() - VERSUS.roundPauseMs / 2) +
    VERSUS.roundPauseMs;
  const broken = rounds.filter((r) => r.winner).length;

  await dealRound(room, latest.n + 1, new Date(startsAt), broken);
}
