import type { RoomError } from "@fluency-arcade/core/features/versus/versus";

import { joinRoom } from "./versusApi";

/**
 * The app's seat in each room it is in, by code, in memory for the app's
 * life (the web keeps its seat in the tab's sessionStorage): a closed app
 * loses its seats, as a closed tab does.
 */
const seats = new Map<string, string>();

/**
 * One join per code, so a remount doesn't take the seat twice. Hand-rolled:
 * a join takes a seat, so it is a mutation, and TanStack Query's mutations
 * don't share one call between two mounts; holding the promise here does,
 * and a failed join is dropped so a retry asks again.
 */
const joins = new Map<string, ReturnType<typeof joinRoom>>();

/** Keeps the seat CREATE ROOM or JOIN took in the room `code`. */
export function keepSeat(code: string, token: string) {
  seats.set(code, token);
}

/** This app's seat token in the room `code`: the one it holds, or PLAYER 2's, taken now. */
export async function seatToken(
  code: string,
): Promise<{ token: string } | { error: RoomError }> {
  const held = seats.get(code);

  if (held) {
    return { token: held };
  }

  let join = joins.get(code);

  if (!join) {
    join = joinRoom(code);
    joins.set(code, join);
  }

  let result: Awaited<typeof join>;

  try {
    result = await join;
  } finally {
    // Settled, either way: a later visit asks again rather than reusing this answer.
    joins.delete(code);
  }

  if ("error" in result) {
    return result;
  }

  keepSeat(code, result.token);

  return result;
}
