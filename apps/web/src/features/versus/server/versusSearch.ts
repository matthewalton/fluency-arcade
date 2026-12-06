"use server";

import { seatStranger } from "./versusOpenRooms";
import {
  makeRoom,
  roomRequest,
  seatPlayer,
  type TakenSeat,
} from "./versusSeats";

/**
 * FIND OPPONENT (ADR 0012, Matchmaking): takes PLAYER 2's seat in an open
 * room in the same pack, or makes an open room with the player's settings
 * and seats them as PLAYER 1 to wait. Returns the room's code and the seat's
 * token; null for a guest, or if the settings are bad or leave nothing to deal.
 */
export async function findOpponent(input: unknown): Promise<TakenSeat | null> {
  const parsed = roomRequest.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const player = await seatPlayer();

  if (!player) {
    return null;
  }

  const { packId, ...choice } = parsed.data;
  const now = new Date();

  return (
    (await seatStranger(packId, choice, player, now)) ??
    makeRoom(packId, choice, player, now, true)
  );
}
