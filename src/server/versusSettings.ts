"use server";

import { mayChangeSettings, type RoomView } from "@/game/versus";
import { canDeal, settingsChange } from "@/game/versusRounds";
import { loadPack } from "@/packs";

import { refused, roomSettings, seated, view } from "./versusRequest";
import { changeSettings, recordMatch, reload, snapshotOf } from "./versusRoom";

/**
 * PLAYER 1 changes the room's game, difficulty and direction: while nobody
 * has joined, or at game over with both players in. The draw is dealt again
 * for the new settings and any REMATCH presses are cancelled, so a rematch
 * only starts once both players have seen the settings it plays.
 */
export async function changeRoomSettings(
  rawCode: unknown,
  rawToken: unknown,
  input: unknown,
): Promise<RoomView> {
  const now = new Date();
  const found = await seated(rawCode, rawToken, now);

  if ("error" in found) {
    return refused(found);
  }

  const { room, seat } = found;
  const parsed = roomSettings.safeParse(input);
  const before = await snapshotOf(room, now);
  const allowed = mayChangeSettings({
    seat,
    joined: before.players.p2 != null,
    won: before.winner != null,
    left: before.left,
  });
  const unchanged: RoomView = { ok: true, seat, snapshot: before };

  if (!parsed.success || !allowed) {
    return unchanged;
  }

  const pack = await loadPack(room.packId);

  if (!canDeal(pack, parsed.data)) {
    return unchanged;
  }

  // The finished match goes into the versus record under the game it was played in.
  await recordMatch(room, before, now);

  if (!(await changeSettings(room, settingsChange(pack, parsed.data)))) {
    return unchanged;
  }

  return view(await reload(room), seat, now, true);
}
