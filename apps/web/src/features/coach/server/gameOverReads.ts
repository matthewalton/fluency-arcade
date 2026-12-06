import { HISTORY_LIMITS } from "@fluency-arcade/core/config/game";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { and, eq, inArray, sql, sum } from "drizzle-orm";
import { z } from "zod";

import { readWordNotes } from "../../../server/data/notes";
import { getDb } from "../../../server/db";
import { itemStat } from "../../../server/schema";

import "server-only";

/** The items missed in one game: at most a game's rounds, each an item id. */
const missedSchema = z
  .array(z.string().min(1).max(100))
  .min(1)
  .max(HISTORY_LIMITS.maxRounds);

/** What game over's tip needs about the items one game missed. */
export interface GameOverReads {
  /**
   * How often the account has missed each item in this pack (wrong answers
   * and timeouts, every prompt kind); an item never played is left out.
   * Null for a guest (ADR 0008).
   */
  totals: Partial<Record<string, number>> | null;
  /** Each item's word note, for guests and accounts alike: notes are pack content. */
  notes: Partial<Record<string, string>>;
}

/**
 * What the game over coach needs about the items missed in one game, in one
 * read so it lands in one go: the one read behind the web's server action
 * and the mobile app's route. A null `userId` is a guest, who gets the notes
 * and no totals. Null for a pack that isn't one or ids that aren't a list of
 * ids; the totals read only the account's own rows, so an id the pack
 * doesn't have finds nothing.
 */
export async function readGameOverReads(
  userId: string | null,
  packId: unknown,
  itemIds: unknown,
): Promise<GameOverReads | null> {
  const ids = missedSchema.safeParse(itemIds);

  if (!ids.success || !isPackId(packId)) {
    return null;
  }

  const unique = [...new Set(ids.data)];
  const allNotes = await readWordNotes(packId);
  const notes = Object.fromEntries(
    unique.flatMap((id) => {
      const note = allNotes.get(id);

      return note === undefined ? [] : [[id, note]];
    }),
  );

  return {
    totals: userId ? await missTotals(userId, packId, unique) : null,
    notes,
  };
}

async function missTotals(
  userId: string,
  packId: string,
  itemIds: string[],
): Promise<Partial<Record<string, number>>> {
  const rows = await getDb()
    .select({
      itemId: itemStat.itemId,
      missed: sum(sql`${itemStat.wrong} + ${itemStat.timeouts}`).mapWith(
        Number,
      ),
    })
    .from(itemStat)
    .where(
      and(
        eq(itemStat.userId, userId),
        eq(itemStat.packId, packId),
        inArray(itemStat.itemId, itemIds),
      ),
    )
    .groupBy(itemStat.itemId);

  return Object.fromEntries(rows.map((r) => [r.itemId, r.missed]));
}
