import { cache } from "react";

import { getCurrentUser } from "@/server/data/user";

import { getDb } from "../../../../server/db";
import type { ArenaView } from "../../arena";
import { seatMatch } from "../arenaRows";
import { viewOf } from "../arenaView";

import "server-only";

/**
 * The signed-in player's first view of an Arena match, for its page's
 * render (#563): the match as stored, never moved on (no fuse ended, no
 * challenge dealt, nothing sent), since a render may run more than once. The
 * browser's first poll moves it on. Null for a guest, an unknown match, one
 * the account isn't in, or one still waiting for its rival.
 */
export const arenaMatchView = cache(
  async (id: string): Promise<ArenaView | null> => {
    const user = await getCurrentUser();
    const read = user && (await seatMatch(getDb(), id, user.id));

    return read ? viewOf(read.match, read.rounds, read.seat) : null;
  },
);
