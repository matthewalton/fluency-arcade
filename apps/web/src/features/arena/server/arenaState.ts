import { z } from "zod";

import { seatPlayer } from "@/features/versus/server/versusSeats";

import type { ArenaView } from "../arena";
import { loadMatch } from "./arenaReferee";
import { seatOfUser } from "./arenaRows";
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
  const parsed = z.uuid().safeParse(id);
  const player = await seatPlayer();

  if (!parsed.success || !player) {
    return null;
  }

  const match = await loadMatch(parsed.data);
  const seat = match && seatOfUser(match, player.userId);

  return match && seat ? advancedView(match, seat, listens, new Date()) : null;
}
