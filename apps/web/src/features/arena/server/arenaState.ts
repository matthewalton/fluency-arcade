import { seatPlayer } from "@/features/versus/server/versusSeats";

import { getDb } from "../../../server/db";
import type { ArenaView } from "../arena";
import { seatMatch } from "./arenaRows";
import { advancedView } from "./arenaTurn";

import "server-only";

/**
 * The match as the session's seat sees it, moved on first (challenges past
 * their deadline ended, the next one dealt): for the match's route handler.
 * Null for a guest, an unknown match, one the account isn't in, or one still
 * waiting for its rival.
 */
export async function arenaState(
  id: string,
  listens: boolean,
): Promise<ArenaView | null> {
  const player = await seatPlayer();
  const read = player && (await seatMatch(getDb(), id, player.userId));

  return read ? advancedView(read.match, read.seat, listens, new Date()) : null;
}
