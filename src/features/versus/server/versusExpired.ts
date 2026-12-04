import { and, eq, inArray, isNotNull, lt } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { versusRoom, versusRound } from "../../../server/schema";
import { reportVersusWarning } from "./versusHealth";
import { stuckMidMatch } from "./versusRules";

import "server-only";

/**
 * Deletes expired rooms, rounds and all: nothing is kept after a room is
 * done. A room among them that was stuck mid-match is reported first, read
 * from its rows before they go (#400); only the call that deleted it
 * reports it, so two room makers at once don't report it twice.
 */
export async function clearExpiredRooms(now: Date): Promise<void> {
  const db = getDb();
  const expired = lt(versusRoom.expiresAt, now);
  const joined = await db
    .select()
    .from(versusRoom)
    .where(
      and(
        expired,
        isNotNull(versusRoom.p2Token),
        eq(versusRoom.p1Left, false),
        eq(versusRoom.p2Left, false),
      ),
    );
  const rounds =
    joined.length > 0
      ? await db
          .select({
            roomId: versusRound.roomId,
            winner: versusRound.winner,
            outcome: versusRound.outcome,
            minigame: versusRound.minigame,
          })
          .from(versusRound)
          .where(
            inArray(
              versusRound.roomId,
              joined.map((r) => r.id),
            ),
          )
          .orderBy(versusRound.n)
      : [];
  const deleted = await db
    .delete(versusRoom)
    .where(expired)
    .returning({ id: versusRoom.id });
  const gone = new Set(deleted.map((r) => r.id));

  for (const room of joined) {
    const played = rounds.filter((r) => r.roomId === room.id);

    if (gone.has(room.id) && stuckMidMatch(room, played)) {
      reportVersusWarning("expired-mid-match", room, {
        ageMinutes: Math.round(
          (now.getTime() - room.createdAt.getTime()) / 60_000,
        ),
        rounds: played.length,
      });
    }
  }
}
