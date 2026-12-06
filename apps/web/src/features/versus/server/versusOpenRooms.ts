import { and, asc, eq, gt, isNotNull, isNull, ne } from "drizzle-orm";

import {
  makerPresence,
  moveToOlder,
  searchOrder,
  seatInFirst,
} from "@/features/versus/matchmaking";
import { roomChannel, seatClientId } from "@/features/versus/versus";
import type { RoomChoice } from "@/features/versus/versusRounds";

import { getDb } from "../../../server/db";
import { presentClients } from "../../../server/realtime";
import { versusRoom } from "../../../server/schema";
import type { SeatPlayer } from "./seatPlayer";
import { reportVersusError } from "./versusHealth";
import type { Room } from "./versusRules";
import { type TakenSeat, takeSeat } from "./versusSeats";

import "server-only";

/**
 * Open rooms: rooms FIND OPPONENT made, waiting for a stranger (ADR 0012,
 * Matchmaking). The pairing rules are in `matchmaking.ts`; this is the
 * database and Ably side of them.
 */

/** Most open rooms one search looks at: far more than wait at once. */
const SEARCH_LIMIT = 20;

/**
 * The open rooms in a pack, oldest first: one query on the open-room index.
 * An account is never paired with itself (two tabs searching at once).
 */
function openRooms(packId: string, userId: string, now: Date): Promise<Room[]> {
  return getDb()
    .select()
    .from(versusRoom)
    .where(
      and(
        eq(versusRoom.packId, packId),
        isNotNull(versusRoom.openSince),
        isNull(versusRoom.p2Token),
        eq(versusRoom.p1Left, false),
        gt(versusRoom.expiresAt, now),
        // Excludes a room with no account in PLAYER 1's seat too: Versus is for accounts only (#519).
        ne(versusRoom.p1UserId, userId),
      ),
    )
    .orderBy(asc(versusRoom.openSince))
    .limit(SEARCH_LIMIT);
}

/** The client ids on a room's channel; null if Ably couldn't say. */
async function presentIn(room: Room): Promise<Set<string> | null> {
  try {
    return await presentClients(roomChannel(room.code));
  } catch (e) {
    reportVersusError("presence-failed", e, room);

    return null;
  }
}

/** Closes a room nobody joined: its maker has gone, or moved to an older open room. */
async function closeOpen(room: Room, now: Date): Promise<void> {
  await getDb()
    .update(versusRoom)
    .set({ openSince: null, expiresAt: now })
    .where(and(eq(versusRoom.id, room.id), isNull(versusRoom.p2Token)));
}

const seatPorts = (player: SeatPlayer, now: Date) => ({
  presence: async (room: Room) =>
    makerPresence(
      room.openSince ?? now,
      await presentIn(room),
      seatClientId(room.code, "p1"),
      now,
    ),
  close: (room: Room) => closeOpen(room, now),
  take: (room: Room) => takeSeat(room, player, now, "search"),
});

/** FIND OPPONENT: PLAYER 2's seat in the best open room whose maker is still here, if any. */
export async function seatStranger(
  packId: string,
  choice: RoomChoice,
  player: SeatPlayer,
  now: Date,
): Promise<TakenSeat | null> {
  return seatInFirst(
    searchOrder(await openRooms(packId, player.userId, now), choice),
    seatPorts(player, now),
  );
}

/**
 * A waiter's catch-up: moves PLAYER 1 of an open room into an older open
 * room in the same pack, taking its PLAYER 2 seat, and closes their own.
 * Null if they stay, as a waiter whose account was just deleted does.
 */
export async function moveWaiter(
  room: Room,
  now: Date,
): Promise<TakenSeat | null> {
  if (!room.p1UserId) {
    return null;
  }

  const player = { name: room.p1Name, userId: room.p1UserId };
  const rooms = searchOrder(await openRooms(room.packId, room.p1UserId, now), {
    ...room,
    random: room.randomGames,
  });
  const mine = and(eq(versusRoom.id, room.id), isNull(versusRoom.p2Token));

  return moveToOlder(room, rooms, {
    ...seatPorts(player, now),
    retire: async () =>
      (
        await getDb()
          .update(versusRoom)
          .set({ openSince: null })
          .where(and(mine, isNotNull(versusRoom.openSince)))
          .returning({ id: versusRoom.id })
      ).length > 0,
    reopen: async () => {
      await getDb()
        .update(versusRoom)
        .set({ openSince: room.openSince })
        .where(mine);
    },
    closeMine: () => closeOpen(room, now),
  });
}
