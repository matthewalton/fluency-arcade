import {
  type DueCard,
  dueCards,
} from "@fluency-arcade/core/game/fsrs/dueCards";
import { and, eq, ne } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { roundResult } from "../../../../server/schema";

import "server-only";

/**
 * An account's due cards in one pack, most at risk first (#598): worked out
 * on read from its whole round log there, so nothing is stored.
 */
export async function readDueCards(
  userId: string,
  packId: string,
): Promise<DueCard[]> {
  const rows = await getDb()
    .select({
      itemId: roundResult.itemId,
      promptKind: roundResult.promptKind,
      outcome: roundResult.outcome,
      at: roundResult.at,
    })
    .from(roundResult)
    .where(
      and(
        eq(roundResult.userId, userId),
        eq(roundResult.packId, packId),
        ne(roundResult.promptKind, "typing"),
      ),
    );

  return dueCards(rows, new Date());
}
