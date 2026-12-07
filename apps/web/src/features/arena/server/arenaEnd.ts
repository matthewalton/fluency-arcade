import {
  otherSeat,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { and, eq, isNull } from "drizzle-orm";
import { revalidateTag } from "next/cache";

import { WORDBOOK_TAG } from "@/features/wordbook/server/wordbookPage";

import { getDb } from "../../../server/db";
import { arenaMatch } from "../../../server/schema";
import { attackCounts } from "../arenaAttacks";
import { arenaHearts, arenaRatingAfter } from "../arenaRules";
import { attackStateOf } from "./arenaCharge";
import { reportArenaError } from "./arenaHealth";
import { arenaHistoryWrites } from "./arenaHistory";
import { arenaRatingWrite, readArenaStanding } from "./arenaRatings";
import { type ArenaRow, type Match, seatPlayerOf } from "./arenaReferee";
import { ARENA_TAG } from "./data/arenaRating";

import "server-only";

/** How a match ends: the seat that lost it, and how (out of hearts, or left). */
export interface MatchEnd {
  loser: Seat;
  reason: "hearts" | "left";
}

/**
 * Ends the match once, in one conditional statement: each player's rating
 * after it (Elo against the other's rating before it), hearts left, attacks
 * sent, cancelled and landed, winner and how it ended. Then the new Arena ratings and both players' rounds in
 * their word history, in one transaction. False when it had already ended.
 */
export async function endMatch(
  match: Match,
  rounds: readonly ArenaRow[],
  { loser, reason }: MatchEnd,
  now: Date,
): Promise<boolean> {
  const p1 = seatPlayerOf(match, "p1");
  const p2 = seatPlayerOf(match, "p2");

  if (!p1 || !p2) {
    return false;
  }

  const winner = otherSeat(loser);
  const [s1, s2] = await Promise.all(
    [p1, p2].map(async (p) =>
      p.userId ? readArenaStanding(p.userId, p.packId) : { matches: 0 },
    ),
  );
  const p1After = arenaRatingAfter(
    p1.rating,
    p2.rating,
    winner === "p1",
    s1.matches,
  );
  const p2After = arenaRatingAfter(
    p2.rating,
    p1.rating,
    winner === "p2",
    s2.matches,
  );
  const hearts = arenaHearts(rounds);
  const attacks = attackCounts(attackStateOf(match, rounds), now.getTime());
  const ended = await getDb()
    .update(arenaMatch)
    .set({
      p1RatingAfter: p1After,
      p2RatingAfter: p2After,
      p1Hearts: hearts.p1,
      p2Hearts: hearts.p2,
      p1AttacksSent: attacks.p1.sent,
      p1AttacksCancelled: attacks.p1.cancelled,
      p1AttacksLanded: attacks.p1.landed,
      p2AttacksSent: attacks.p2.sent,
      p2AttacksCancelled: attacks.p2.cancelled,
      p2AttacksLanded: attacks.p2.landed,
      winner,
      reason,
      endedAt: now,
    })
    .where(and(eq(arenaMatch.id, match.id), isNull(arenaMatch.endedAt)))
    .returning({ id: arenaMatch.id });

  if (ended.length === 0) {
    return false;
  }

  try {
    const seats = [
      { seat: "p1" as const, player: p1, after: p1After },
      { seat: "p2" as const, player: p2, after: p2After },
    ];
    const writes = (
      await Promise.all(
        seats.map(async ({ seat, player, after }) => {
          // A deleted account keeps nothing.
          if (!player.userId) {
            return [];
          }

          const pack = await loadPack(player.packId);

          return [
            arenaRatingWrite(player.userId, player.packId, after),
            ...arenaHistoryWrites(
              pack,
              match,
              seat,
              { ...player, userId: player.userId },
              rounds,
              now,
            ),
          ];
        }),
      )
    ).flat();

    if (writes.length > 0) {
      // neon-http runs a batch as one transaction, so a failed one wrote
      // nothing: try once more before game over's numbers stay unsaved.
      const batch = () => getDb().batch([writes[0], ...writes.slice(1)]);

      try {
        await batch();
      } catch {
        await batch();
      }
    }
  } catch (error) {
    // The result stands; only the ratings or history failed to land, twice.
    reportArenaError("end-failed", error);
  }

  revalidateTag(ARENA_TAG, { expire: 0 });
  revalidateTag(WORDBOOK_TAG, { expire: 0 });

  return true;
}
