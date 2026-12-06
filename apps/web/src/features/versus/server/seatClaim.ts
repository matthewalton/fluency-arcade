import { VERSUS } from "@fluency-arcade/core/config/game";
import { and, eq, gt, isNotNull, isNull } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";

import type * as schema from "../../../server/schema.ts";
import { versusRoom } from "../../../server/schema.ts";

/** How PLAYER 2 came to the seat: JOIN by room code, or FIND OPPONENT (a search, or a waiter's move). */
export type SeatFrom = "code" | "search";

/**
 * The one conditional UPDATE that takes PLAYER 2's seat: it lands only on an
 * empty seat in a live room, so of two players taking it at once one sits.
 * From a search the room must still be open too: a waiter moving to an older
 * room takes its own off the search first, and nobody may sit in it then.
 */
export function seatClaim(
  db: NeonHttpDatabase<typeof schema>,
  roomId: string,
  seat: { p2Name: string | null; p2UserId: string | null; p2Token: string },
  now: Date,
  from: SeatFrom,
) {
  return db
    .update(versusRoom)
    .set({
      ...seat,
      joinedAt: now,
      expiresAt: new Date(now.getTime() + VERSUS.matchMs),
      openSince: null,
    })
    .where(
      and(
        eq(versusRoom.id, roomId),
        isNull(versusRoom.p2Token),
        gt(versusRoom.expiresAt, now),
        from === "search" ? isNotNull(versusRoom.openSince) : undefined,
      ),
    );
}
