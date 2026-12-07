import { DIFFICULTIES, RACE_TEXTS } from "@fluency-arcade/core/config/game";
import {
  isRoomCode,
  type RoomView,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import { VERSUS_MINIGAME_IDS } from "@fluency-arcade/core/game/minigames/shared/ids";
import { z } from "zod";

import { DIRECTIONS } from "../../../server/schema";
import { findRoom } from "./versusRoom";
import type { Room } from "./versusRules";
import { broadcast, snapshotOf } from "./versusSnapshot";
import { seatOf } from "./versusTokens";

import "server-only";

/**
 * What the versus server actions check first: the room code, the caller's
 * seat token and the room's settings, all sent by the browser as `unknown`.
 */

export const roomCode = z.string().refine(isRoomCode);
const token = z.string().min(16).max(100);

/** A room's game, difficulty, direction and text, and RANDOM's ticked games (`settleChoice` checks them against the pack). */
export const roomSettings = z.strictObject({
  minigame: z.enum(VERSUS_MINIGAME_IDS),
  random: z.array(z.enum(VERSUS_MINIGAME_IDS)).nullish(),
  direction: z.enum(DIRECTIONS),
  difficulty: z.enum(DIFFICULTIES),
  raceText: z.enum(RACE_TEXTS),
});

type Seated = { room: Room; seat: Seat } | { error: "missing" | "left" };

/** The room and the caller's seat in it; `missing` if the room is gone or the token holds no seat. */
export async function seated(
  rawCode: unknown,
  rawToken: unknown,
  now: Date,
): Promise<Seated> {
  const c = roomCode.safeParse(rawCode);
  const t = token.safeParse(rawToken);

  if (!c.success || !t.success) {
    return { error: "missing" };
  }

  const room = await findRoom(c.data, now);

  if (!room) {
    return { error: "missing" };
  }

  const seat = seatOf(room, t.data);

  if (!seat) {
    return { error: "missing" };
  }

  if (seat === "p1" ? room.p1Left : room.p2Left) {
    return { error: "left" };
  }

  return { room, seat };
}

export const refused = (found: { error: "missing" | "left" }): RoomView => ({
  ok: false,
  error: found.error,
});

export async function view(
  room: Room,
  seat: Seat,
  now: Date,
  send: boolean,
): Promise<RoomView> {
  const snapshot = await snapshotOf(room, now);

  if (send) {
    await broadcast(snapshot);
  }

  return { ok: true, seat, snapshot };
}
