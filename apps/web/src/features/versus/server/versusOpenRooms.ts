import { VERSUS_RATING } from "@fluency-arcade/core/config/game";
import {
  roomChannel,
  seatClientId,
} from "@fluency-arcade/core/features/versus/versus";
import type { RoomChoice } from "@fluency-arcade/core/features/versus/versusRounds";
import {
  and,
  asc,
  eq,
  getTableColumns,
  gt,
  isNotNull,
  isNull,
  ne,
  sql,
} from "drizzle-orm";

import {
  makerPresence,
  moveToOlder,
  searchOrder,
  seatInFirst,
} from "@/features/versus/matchmaking";

import { getDb } from "../../../server/db";
import { presentClients } from "../../../server/realtime";
import { versusRating, versusRoom } from "../../../server/schema";
import type { SeatPlayer } from "./seatPlayer";
import { reportVersusError } from "./versusHealth";
import { ratingOf } from "./versusRatings";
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

/** An open room, with its maker's Versus rating in the room's pack. */
type OpenRoom = Room & { makerRating: number };

/**
 * The open rooms in a pack, oldest first: one query on the open-room index,
 * each with its maker's rating (the start rating with none yet). An account
 * is never paired with itself (two tabs searching at once).
 */
function openRooms(
  packId: string,
  userId: string,
  now: Date,
): Promise<OpenRoom[]> {
  return getDb()
    .select({
      ...getTableColumns(versusRoom),
      makerRating:
        sql<number>`coalesce(${versusRating.rating}, ${VERSUS_RATING.start})`.mapWith(
          Number,
        ),
    })
    .from(versusRoom)
    .leftJoin(
      versusRating,
      and(
        eq(versusRating.userId, versusRoom.p1UserId),
        eq(versusRating.packId, versusRoom.packId),
      ),
    )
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
  const [rooms, rating] = await Promise.all([
    openRooms(packId, player.userId, now),
    ratingOf(packId, player.userId),
  ]);

  return seatInFirst(
    searchOrder(rooms, choice, rating),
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
  const [open, rating] = await Promise.all([
    openRooms(room.packId, room.p1UserId, now),
    ratingOf(room.packId, room.p1UserId),
  ]);
  const rooms = searchOrder(
    open,
    { ...room, random: room.randomGames },
    rating,
  );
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
