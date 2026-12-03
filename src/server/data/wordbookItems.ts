import { and, eq, sql } from "drizzle-orm";

import { loadPack } from "@/packs";

import { getDb } from "../db";
import { itemStat } from "../schema";

import "server-only";

const itemIds = new Map<string, Set<string>>();

/** Every item id in the pack, retired ones included (ids are never reused). Loads the pack on first use. */
export async function loadItemIds(packId: string): Promise<Set<string>> {
  let ids = itemIds.get(packId);

  if (!ids) {
    const pack = await loadPack(packId);

    ids = new Set([...pack.words, ...pack.grammar].map((i) => i.id));
    itemIds.set(packId, ids);
  }

  return ids;
}

/**
 * The account's item stats in one pack, for items the pack knows: one array
 * parameter, so counts and pages leave out the same unknown items.
 */
export const mine = (userId: string, packId: string, ids: Set<string>) =>
  and(
    eq(itemStat.userId, userId),
    eq(itemStat.packId, packId),
    sql`${itemStat.itemId} = any(${sql.param([...ids])}::text[])`,
  );

/** How many items an account has missed in one pack: an item is missed once any of its prompt kinds has a miss. */
export async function readMissedCount(
  userId: string,
  packId: string,
): Promise<number> {
  const ids = await loadItemIds(packId);
  const [{ n }] = await getDb()
    .select({ n: sql<number>`count(distinct ${itemStat.itemId})::int` })
    .from(itemStat)
    .where(
      and(
        mine(userId, packId, ids),
        sql`${itemStat.wrong} + ${itemStat.timeouts} > 0`,
      ),
    );

  return n;
}
