import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { VERSUS } from "@/config/game";
import {
  dealDraw,
  type RoomChoice,
  settleChoice,
} from "@/features/versus/versusRounds";
import { listPacks, loadPack } from "@/packs";

import { getAuth } from "../../../server/auth";
import { getDb } from "../../../server/db";
import { versusRoom } from "../../../server/schema";
import { dealFirstRound } from "./versusDeal";
import { roomSettings } from "./versusRequest";
import { findRoom } from "./versusRoom";
import type { Room } from "./versusRules";
import { broadcast, snapshotOf } from "./versusSnapshot";
import { hashToken, newToken, randomCode } from "./versusTokens";

import "server-only";

/**
 * Making a room and taking its seats, shared by CREATE ROOM, JOIN and FIND
 * OPPONENT. A seat is held by a secret token the browser keeps for the tab;
 * guests and accounts both play. An account lends the room its name, and its
 * id from the session, so a won match goes into its versus record.
 */

/** A room's settings as the browser sends them: the pack, and the game, difficulty and direction. */
export const roomRequest = roomSettings.extend({
  packId: z.string().refine((id) => listPacks().some((p) => p.id === id)),
});

/** Who sits in a seat: an account's id and name, or nulls for a guest. */
export interface SeatPlayer {
  userId: string | null;
  name: string | null;
}

/** A seat just taken: the room's code and the secret that holds the seat. */
export interface TakenSeat {
  code: string;
  token: string;
}

/**
 * Who takes a seat, from the session only: the account's id and its name,
 * cut to fit, or nulls for a guest (and if the session can't be read).
 */
export async function seatPlayer(): Promise<SeatPlayer> {
  let session: Awaited<
    ReturnType<ReturnType<typeof getAuth>["api"]["getSession"]>
  >;

  try {
    session = await getAuth().api.getSession({ headers: await headers() });
  } catch (error) {
    // The session can't be read: seat a guest, and log why.
    console.error(error);
    session = null;
  }

  const name = session?.user.name.trim();

  return {
    userId: session?.user.id ?? null,
    name: name ? name.slice(0, VERSUS.maxNameLength) : null,
  };
}

/**
 * Makes a room with the maker's pack, minigame (or RANDOM's ticked games, the
 * first match's game drawn from them), direction and difficulty, the maker
 * in PLAYER 1's seat. `open`: made by FIND OPPONENT, so strangers may take
 * PLAYER 2's seat. Null if the choice leaves nothing to deal.
 */
export async function makeRoom(
  packId: string,
  choice: RoomChoice,
  player: SeatPlayer,
  now: Date,
  open: boolean,
): Promise<TakenSeat | null> {
  const pack = await loadPack(packId);
  const room = settleChoice(pack, choice, null);

  if (!room) {
    return null;
  }

  const db = getDb();

  // Expired rooms go, rounds and all: nothing is kept after a room is done.
  await db.delete(versusRoom).where(lt(versusRoom.expiresAt, now));

  let code = randomCode();

  for (let i = 0; i < 10 && (await findRoom(code, now)); i++) {
    code = randomCode();
  }

  const secret = newToken();

  await db.insert(versusRoom).values({
    code,
    packId,
    ...room,
    draw: dealDraw(pack, room),
    p1Name: player.name,
    p1UserId: player.userId,
    p1Token: hashToken(secret),
    expiresAt: new Date(now.getTime() + VERSUS.waitMs),
    openSince: open ? now : null,
  });

  return { code, token: secret };
}

/**
 * Takes PLAYER 2's seat, if still empty: one conditional UPDATE, so of two
 * players taking it at once only one sits. The room is no longer open, and
 * the first round is dealt straight away. Null if someone sat first.
 */
export async function takeSeat(
  room: Room,
  player: SeatPlayer,
  now: Date,
): Promise<TakenSeat | null> {
  const secret = newToken();
  const joined = (
    await getDb()
      .update(versusRoom)
      .set({
        p2Name: player.name,
        p2UserId: player.userId,
        p2Token: hashToken(secret),
        joinedAt: now,
        expiresAt: new Date(now.getTime() + VERSUS.matchMs),
        openSince: null,
      })
      .where(
        and(
          eq(versusRoom.id, room.id),
          isNull(versusRoom.p2Token),
          gt(versusRoom.expiresAt, now),
        ),
      )
      .returning()
  ).at(0);

  if (!joined) {
    return null;
  }

  await dealFirstRound(joined, now);
  await broadcast(await snapshotOf(joined, now));

  return { code: joined.code, token: secret };
}
