import { eq } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";

import type * as schema from "../../../server/schema.ts";
import { versusMatch, versusRoom } from "../../../server/schema.ts";

/**
 * The updates that clear an account's name from every room and match seat it
 * held, for one batch just before the account is deleted: deleting it nulls
 * the seats' user ids, and the name goes with it, so other players' records
 * show the seat as a guest. Takes the database so it builds without one.
 */
export function seatNameClears(
  db: NeonHttpDatabase<typeof schema>,
  userId: string,
) {
  return [
    db
      .update(versusRoom)
      .set({ p1Name: null })
      .where(eq(versusRoom.p1UserId, userId)),
    db
      .update(versusRoom)
      .set({ p2Name: null })
      .where(eq(versusRoom.p2UserId, userId)),
    db
      .update(versusMatch)
      .set({ p1Name: null })
      .where(eq(versusMatch.p1UserId, userId)),
    db
      .update(versusMatch)
      .set({ p2Name: null })
      .where(eq(versusMatch.p2UserId, userId)),
  ] as const;
}
