"use server";

import {
  matchEnded,
  mayChangeSettings,
  type RoomView,
} from "@fluency-arcade/core/features/versus/versus";
import {
  settingsChange,
  settleChoice,
} from "@fluency-arcade/core/features/versus/versusRounds";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { updateTag } from "next/cache";

import { VERSUS_TAG } from "./data/versusRecord";
import { refused, roomSettings, seated, view } from "./versusRequest";
import { changeSettings, reload } from "./versusRoom";
import { settingsOf } from "./versusRules";
import { recordMatch, snapshotOf } from "./versusSnapshot";

/**
 * PLAYER 1 changes the room's game (or RANDOM's ticked games, which draw a
 * new game at once, never the one just played), difficulty and direction:
 * while nobody has joined, or at game over with both players in. The draw is dealt again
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
    won: matchEnded(before),
    left: before.left,
  });
  const unchanged: RoomView = { ok: true, seat, snapshot: before };

  if (!parsed.success || !allowed) {
    return unchanged;
  }

  const pack = await loadPack(room.packId);
  const settled = settleChoice(
    pack,
    parsed.data,
    matchEnded(before) ? before.played.minigame : null,
    { ...settingsOf(room), randomGames: room.randomGames },
  );

  if (!settled) {
    return unchanged;
  }

  // The finished match goes into the versus record under the game it was played in.
  await recordMatch(room, before, now);

  if (matchEnded(before)) {
    updateTag(VERSUS_TAG);
  }

  if (!(await changeSettings(room, settingsChange(pack, settled)))) {
    return unchanged;
  }

  return view(await reload(room), seat, now, true);
}
