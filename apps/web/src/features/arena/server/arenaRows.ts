/**
 * An Arena match's rows as they are stored, read without moving the match on.
 * The database is passed in, so `node --test` can see every statement sent.
 */
import type { Seat } from "@fluency-arcade/core/features/versus/versus";
import { asc, eq } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import { z } from "zod";

import type * as schema from "../../../server/schema.ts";
import { arenaMatch, arenaRound } from "../../../server/schema.ts";
import type { ArenaRow, Match } from "./arenaReferee.ts";

import "server-only";

type Db = NeonHttpDatabase<typeof schema>;

/** The seat an account holds in the match, if either. */
export function seatOfUser(match: Match, userId: string): Seat | null {
  if (match.p1UserId === userId) {
    return "p1";
  }

  return match.p2UserId === userId ? "p2" : null;
}

export async function matchRow(db: Db, id: string): Promise<Match | null> {
  const rows = await db.select().from(arenaMatch).where(eq(arenaMatch.id, id));

  return rows.at(0) ?? null;
}

export function roundRows(db: Db, matchId: string): Promise<ArenaRow[]> {
  return db
    .select()
    .from(arenaRound)
    .where(eq(arenaRound.matchId, matchId))
    .orderBy(asc(arenaRound.seat), asc(arenaRound.n));
}

/**
 * The match and its challenges as `userId`'s seat finds them, only read:
 * nothing past its fuse is ended and nothing is dealt (#563), so a page's
 * render may run it. Null for an id that isn't a match's or a match the
 * account isn't in.
 */
export async function seatMatch(
  db: Db,
  id: string,
  userId: string,
): Promise<{ match: Match; rounds: ArenaRow[]; seat: Seat } | null> {
  const parsed = z.uuid().safeParse(id);
  const match = parsed.success ? await matchRow(db, parsed.data) : null;
  const seat = match && seatOfUser(match, userId);

  return match && seat
    ? { match, rounds: await roundRows(db, match.id), seat }
    : null;
}
