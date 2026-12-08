import {
  matchEnded,
  type RoomSnapshot,
} from "@fluency-arcade/core/features/versus/versus";
import {
  dealDraw,
  drawGame,
} from "@fluency-arcade/core/features/versus/versusRounds";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { and, eq } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { versusRoom } from "../../../server/schema";
import { reload } from "./versusRoom";
import { type Room, settingsOf } from "./versusRules";
import { snapshotOf } from "./versusSnapshot";

import "server-only";

/**
 * Once a RANDOM room's match is over, draws the next match's game straight
 * away, never the one just played while another ticked game can deal, and
 * deals its draw, so both players see what the rematch plays before pressing
 * REMATCH. Drawn once per match: the UPDATE only lands while the room's game
 * is still the one played. Returns the room as stored after.
 */
async function drawNextGame(room: Room, snapshot: RoomSnapshot) {
  const played = snapshot.played.minigame;

  if (!room.randomGames || !matchEnded(snapshot) || room.minigame !== played) {
    return room;
  }

  const pack = await loadPack(room.packId);
  const settings = settingsOf(room);
  const minigame = drawGame(pack, settings, room.randomGames, played);

  if (!minigame || minigame === played) {
    return room;
  }

  await getDb()
    .update(versusRoom)
    .set({ minigame, draw: dealDraw(pack, { ...settings, minigame }) })
    .where(
      and(
        eq(versusRoom.id, room.id),
        eq(versusRoom.match, room.match),
        eq(versusRoom.minigame, played),
      ),
    );

  // Another request may have drawn it first: the stored room has the game either way.
  return reload(room);
}

/** The room's snapshot, after a won match in a RANDOM room has drawn its next game. */
export async function settledSnapshot(
  room: Room,
  now: Date,
): Promise<{ room: Room; snapshot: RoomSnapshot }> {
  const snapshot = await snapshotOf(room, now);
  const next = await drawNextGame(room, snapshot);

  return next === room
    ? { room, snapshot }
    : { room: next, snapshot: await snapshotOf(next, now) };
}
