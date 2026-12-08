import { VERSUS } from "@fluency-arcade/core/config/game";
import {
  roomChannel,
  type Seat,
  seatClientId,
} from "@fluency-arcade/core/features/versus/versus";
import type { settingsChange } from "@fluency-arcade/core/features/versus/versusRounds";
import { and, desc, eq, gt, isNotNull, isNull, sql } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { presentClients } from "../../../server/realtime";
import { versusRoom } from "../../../server/schema";
import { seatNameClears } from "./seatNames";
import { loadRounds } from "./versusDeal";
import { reportVersusError } from "./versusHealth";
import { matchOver, presenceDue, type Room, scoreOf } from "./versusRules";

import "server-only";

/**
 * A versus room itself (ADR 0012): finding it, leaving it, presence,
 * settings. Every decision is one conditional UPDATE, so whichever request
 * the database runs first wins and the other changes nothing.
 */

/** The live room with this code, if any. */
export async function findRoom(code: string, now: Date): Promise<Room | null> {
  const room = (
    await getDb()
      .select()
      .from(versusRoom)
      .where(and(eq(versusRoom.code, code), gt(versusRoom.expiresAt, now)))
      .orderBy(desc(versusRoom.createdAt))
      .limit(1)
  ).at(0);

  return room ?? null;
}

/** The room as stored now, after a change made by this request. */
export async function reload(room: Room): Promise<Room> {
  const fresh = (
    await getDb().select().from(versusRoom).where(eq(versusRoom.id, room.id))
  ).at(0);

  return fresh ?? room;
}

/** A match was just won: the room closes VERSUS.closeMs from now unless a rematch starts. */
export async function closeLater(room: Room, now: Date): Promise<void> {
  await getDb()
    .update(versusRoom)
    .set({ expiresAt: new Date(now.getTime() + VERSUS.closeMs) })
    .where(and(eq(versusRoom.id, room.id), eq(versusRoom.match, room.match)));
}

/**
 * A seat leaves the room. Before the match is won that loses it; the room
 * closes at once when nobody is left in it, and otherwise VERSUS.closeMs
 * after the match ended. Returns false if the seat had already left.
 */
export async function leave(
  room: Room,
  seat: Seat,
  now: Date,
): Promise<boolean> {
  const db = getDb();
  const mine = seat === "p1" ? versusRoom.p1Left : versusRoom.p2Left;
  const after = (
    await db
      .update(versusRoom)
      .set(seat === "p1" ? { p1Left: true } : { p2Left: true })
      .where(and(eq(versusRoom.id, room.id), eq(mine, false)))
      .returning()
  ).at(0);

  if (!after) {
    return false;
  }

  const empty = !after.p2Token || (after.p1Left && after.p2Left);
  const midMatch =
    after.p2Token && !matchOver(scoreOf(await loadRounds(room.id)));

  if (empty) {
    await db
      .update(versusRoom)
      .set({ expiresAt: now, openSince: null })
      .where(eq(versusRoom.id, room.id));
  } else if (midMatch) {
    await closeLater(after, now);
  }

  return true;
}

/**
 * Seats gone from the room's Ably presence leave it. Ably keeps a dropped
 * connection present for 15 seconds, so a player who comes back sooner never
 * shows as gone. Checked only once the match's first prompt has shown for a
 * while (`presenceDue`), so a browser still connecting isn't taken for gone.
 * Returns true if anyone left.
 */
export async function checkPresence(room: Room, now: Date): Promise<boolean> {
  if (!room.p2Token || room.p1Left || room.p2Left) {
    return false;
  }

  if (!presenceDue((await loadRounds(room.id)).at(0), now)) {
    return false;
  }

  let present: Set<string>;

  try {
    present = await presentClients(roomChannel(room.code));
  } catch (e) {
    reportVersusError("presence-failed", e, room);

    return false;
  }

  let changed = false;

  for (const seat of ["p1", "p2"] as const) {
    if (!present.has(seatClientId(room.code, seat))) {
      changed = (await leave(await reload(room), seat, now)) || changed;
    }
  }

  return changed;
}

/**
 * PLAYER 1 changes the room's settings (`settingsChange`: a fresh draw, and
 * any REMATCH presses cancelled). The caller has checked `mayChangeSettings`
 * and that the settings can deal; the UPDATE only lands if the room is still
 * in a state that allows it: nobody joined (or, at game over, the same match)
 * and nobody left. Each change carries every setting, so the last one to
 * land wins. Returns false if it didn't land.
 */
export async function changeSettings(
  room: Room,
  change: ReturnType<typeof settingsChange>,
): Promise<boolean> {
  const changed = await getDb()
    .update(versusRoom)
    .set({
      ...change,
      settingsChanges: sql`${versusRoom.settingsChanges} + 1`,
    })
    .where(
      and(
        eq(versusRoom.id, room.id),
        eq(versusRoom.match, room.match),
        eq(versusRoom.p1Left, false),
        eq(versusRoom.p2Left, false),
        room.p2Token
          ? isNotNull(versusRoom.p2Token)
          : isNull(versusRoom.p2Token),
      ),
    )
    .returning({ id: versusRoom.id });

  return changed.length > 0;
}

/** Clear an account's name from its versus seats, just before it is deleted (see `seatNameClears`). */
export async function clearSeatNames(userId: string) {
  const db = getDb();

  await db.batch(seatNameClears(db, userId));
}
