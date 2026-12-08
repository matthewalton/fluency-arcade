import { VERSUS } from "@fluency-arcade/core/config/game";
import {
  dealDraw,
  type RoomChoice,
  settleChoice,
} from "@fluency-arcade/core/features/versus/versusRounds";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";
import { headers } from "next/headers";
import { z } from "zod";

import { getAuth } from "../../../server/auth";
import { getDb } from "../../../server/db";
import { versusRoom } from "../../../server/schema";
import { seatClaim, type SeatFrom } from "./seatClaim";
import { type SeatPlayer, seatPlayerOf } from "./seatPlayer";
import { dealFirstRound } from "./versusDeal";
import { clearExpiredRooms } from "./versusExpired";
import { roomSettings } from "./versusRequest";
import { findRoom } from "./versusRoom";
import type { Room } from "./versusRules";
import { broadcast, snapshotOf } from "./versusSnapshot";
import { hashToken, newToken, randomCode } from "./versusTokens";

import "server-only";

/**
 * Making a room and taking its seats, shared by CREATE ROOM, JOIN and FIND
 * OPPONENT. A seat is held by a secret token the browser keeps for the tab.
 * Only accounts play (#519): the account lends the room its name, and its id
 * from the session, so a won match goes into its versus record.
 */

/** A room's settings as the browser sends them: the pack, and the game, difficulty and direction. */
export const roomRequest = roomSettings.extend({
  packId: z.string().refine((id) => listPacks().some((p) => p.id === id)),
});

/** A seat just taken: the room's code and the secret that holds the seat. */
export interface TakenSeat {
  code: string;
  token: string;
}

/**
 * Who takes a seat, from the session only: the account, or null for a guest
 * (and if the session can't be read), who is refused.
 */
export async function seatPlayer(): Promise<SeatPlayer | null> {
  try {
    const session = await getAuth().api.getSession({
      headers: await headers(),
    });

    return seatPlayerOf(session?.user ?? null);
  } catch (error) {
    // The session can't be read: refuse the seat, and log why.
    console.error(error);

    return null;
  }
}

/**
 * Makes a room with the maker's pack, minigame (or RANDOM's ticked games, the
 * first match's game drawn from them), direction and difficulty, the maker
 * in PLAYER 1's seat. `open`: made by FIND OPPONENT, so strangers may take
 * PLAYER 2's seat and its matches are rated. Null if the choice leaves nothing to deal.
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

  await clearExpiredRooms(now);

  let code = randomCode();

  for (let i = 0; i < 10 && (await findRoom(code, now)); i++) {
    code = randomCode();
  }

  const secret = newToken();

  await getDb()
    .insert(versusRoom)
    .values({
      code,
      packId,
      ...room,
      draw: dealDraw(pack, room),
      p1Name: player.name,
      p1UserId: player.userId,
      p1Token: hashToken(secret),
      expiresAt: new Date(now.getTime() + VERSUS.waitMs),
      openSince: open ? now : null,
      matchmade: open,
    });

  return { code, token: secret };
}

/**
 * Takes PLAYER 2's seat, if still empty (`seatClaim`: from a search, only in
 * a room still open). The room is no longer open, and the first round is
 * dealt straight away. Null if someone sat first.
 */
export async function takeSeat(
  room: Room,
  player: SeatPlayer,
  now: Date,
  from: SeatFrom,
): Promise<TakenSeat | null> {
  const secret = newToken();
  const joined = (
    await seatClaim(
      getDb(),
      room.id,
      {
        p2Name: player.name,
        p2UserId: player.userId,
        p2Token: hashToken(secret),
      },
      now,
      from,
    ).returning()
  ).at(0);

  if (!joined) {
    return null;
  }

  await dealFirstRound(joined, now);
  await broadcast(await snapshotOf(joined, now));

  return { code: joined.code, token: secret };
}
