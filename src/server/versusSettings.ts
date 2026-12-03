"use server";

import { mayChangeSettings, type RoomView } from "@/game/versus";
import { canDeal, dealDraw } from "@/game/versusRounds";
import { loadPack } from "@/packs";

import { refused, roomSettings, seated, view } from "./versusRequest";
import {
  changeSettings,
  isWon,
  leftOf,
  recordMatch,
  reload,
  snapshotOf,
} from "./versusRoom";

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
  const won = room.p2Token != null && (await isWon(room));
  const allowed = mayChangeSettings({
    seat,
    joined: room.p2Token != null,
    won,
    left: leftOf(room),
  });

  if (!parsed.success || !allowed) {
    return view(room, seat, now, false);
  }

  const pack = await loadPack(room.packId);

  if (!canDeal(pack, parsed.data)) {
    return view(room, seat, now, false);
  }

  // The finished match goes into the versus record under the game it was played in.
  if (won) {
    await recordMatch(room, await snapshotOf(room, now), now);
  }

  const changed = await changeSettings(
    room,
    parsed.data,
    dealDraw(pack, parsed.data),
  );

  return view(changed ? await reload(room) : room, seat, now, changed);
}
