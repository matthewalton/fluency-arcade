import { COUNTDOWN_MS, VERSUS } from "@fluency-arcade/core/config/game";
import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import { dealDraw } from "@fluency-arcade/core/features/versus/versusRounds";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { and, eq } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { versusRoom, versusRound } from "../../../server/schema";
import { loadRounds, roundRow } from "./versusDeal";
import {
  leftOf,
  matchOver,
  type Room,
  scoreOf,
  settingsOf,
} from "./versusRules";

import "server-only";

/**
 * A seat presses REMATCH once the match is won and both players are still in
 * the room. The press that finds the other's already in starts the next
 * match: the last rounds go, a fresh draw is dealt and the countdown runs
 * again, all in one transaction. Returns true if anything changed.
 */
export async function askRematch(
  room: Room,
  seat: Seat,
  now: Date,
): Promise<boolean> {
  if (!room.p2Token || leftOf(room).length > 0) {
    return false;
  }

  const rounds = await loadRounds(room.id);

  if (!matchOver(scoreOf(rounds))) {
    return false;
  }

  const db = getDb();
  const mine = seat === "p1" ? versusRoom.p1Rematch : versusRoom.p2Rematch;
  const asked = (
    await db
      .update(versusRoom)
      .set(seat === "p1" ? { p1Rematch: true } : { p2Rematch: true })
      .where(
        and(
          eq(versusRoom.id, room.id),
          eq(versusRoom.match, room.match),
          eq(mine, false),
          eq(versusRoom.p1Left, false),
          eq(versusRoom.p2Left, false),
        ),
      )
      .returning()
  ).at(0);

  if (!asked) {
    return false;
  }

  // Row locks make exactly one press see both: the second one, which starts the match.
  if (!asked.p1Rematch || !asked.p2Rematch) {
    return true;
  }

  // From the row the press's UPDATE returned: PLAYER 1 may have changed the settings since `room` was read.
  const draw = dealDraw(await loadPack(room.packId), settingsOf(asked));
  const startsAt = new Date(
    now.getTime() + VERSUS.rematchLeadMs + COUNTDOWN_MS,
  );

  await db.batch([
    db.delete(versusRound).where(eq(versusRound.roomId, room.id)),
    db
      .update(versusRoom)
      .set({
        match: asked.match + 1,
        p1Rematch: false,
        p2Rematch: false,
        draw,
        expiresAt: new Date(now.getTime() + VERSUS.matchMs),
      })
      .where(eq(versusRoom.id, room.id)),
    db.insert(versusRound).values(roundRow({ ...asked, draw }, 1, startsAt, 0)),
  ]);

  return true;
}
