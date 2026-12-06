import { VERSUS } from "@fluency-arcade/core/config/game";

/** Who sits in a seat: an account's id, and its name (null if blank or cleared). */
export interface SeatPlayer {
  userId: string;
  name: string | null;
}

/**
 * Who takes a seat, from the session's user: the account's id and its name,
 * cut to fit. Null for a guest, who can't play Versus (#519).
 */
export function seatPlayerOf(
  user: { id: string; name: string } | null,
): SeatPlayer | null {
  if (!user) {
    return null;
  }

  const name = user.name.trim();

  return {
    userId: user.id,
    name: name ? name.slice(0, VERSUS.maxNameLength) : null,
  };
}
