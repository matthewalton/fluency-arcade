"use server";

import { z } from "zod";

import { HISTORY_LIMITS, VERSUS } from "@/config/game";
import {
  roomChannel,
  type RoomView,
  seatClientId,
} from "@/features/versus/versus";

import { subscribeToken } from "../../../server/ably";
import { answer } from "./versusAnswer";
import { advance } from "./versusDeal";
import { settledSnapshot } from "./versusNextGame";
import { askRematch } from "./versusRematch";
import { refused, roomCode, seated, view } from "./versusRequest";
import { closeLater, findRoom, leave, reload } from "./versusRoom";
import {
  makeRoom,
  roomRequest,
  seatPlayer,
  type TakenSeat,
  takeSeat,
} from "./versusSeats";
import { broadcast, recordMatch, snapshotOf } from "./versusSnapshot";

/**
 * Versus server actions (ADR 0012). Browsers only listen on Ably; everything
 * they do comes through here (asking for the room goes through its route
 * handler, `src/app/api/versus/[code]/route.ts`), and the reply is the room
 * as it now stands.
 * Making a room and taking its seats is in `versusSeats.ts`.
 */

/**
 * Makes a room with the maker's settings (CREATE ROOM). Returns its code and
 * the maker's seat token; null if the settings are bad or leave nothing to deal.
 */
export async function createRoom(input: unknown): Promise<TakenSeat | null> {
  const parsed = roomRequest.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const { packId, ...choice } = parsed.data;

  return makeRoom(packId, choice, await seatPlayer(), new Date(), false);
}

/** Takes the empty seat: PLAYER 2. The first round is dealt straight away. */
export async function joinRoom(
  rawCode: unknown,
): Promise<
  { ok: true; token: string } | { ok: false; error: "missing" | "full" }
> {
  const c = roomCode.safeParse(rawCode);

  if (!c.success) {
    return { ok: false, error: "missing" };
  }

  const now = new Date();
  const room = await findRoom(c.data, now);

  if (!room) {
    return { ok: false, error: "missing" };
  }

  const taken = await takeSeat(room, await seatPlayer(), now, "code");

  return taken
    ? { ok: true, token: taken.token }
    : { ok: false, error: "full" };
}

/** One answer to round `n`. The first right answer the server receives wins the round. */
export async function answerRound(
  rawCode: unknown,
  rawToken: unknown,
  n: unknown,
  given: unknown,
): Promise<RoomView> {
  const now = new Date();
  const found = await seated(rawCode, rawToken, now);

  if ("error" in found) {
    return refused(found);
  }

  const round = z.int().min(1).max(VERSUS.maxRounds).safeParse(n);
  const text = z.string().min(1).safeParse(given);

  if (!round.success || !text.success) {
    return view(found.room, found.seat, now, false);
  }

  const changed = await answer(
    found.room,
    found.seat,
    round.data,
    text.data.slice(0, HISTORY_LIMITS.maxGivenLength),
    now,
  );

  if (!changed) {
    return view(found.room, found.seat, now, false);
  }

  await advance(found.room, now);
  const { room, snapshot } = await settledSnapshot(found.room, now);

  if (snapshot.winner) {
    await closeLater(room, now);
  }

  await broadcast(snapshot);
  await recordMatch(room, snapshot, now);

  return { ok: true, seat: found.seat, snapshot };
}

/** Presses REMATCH. When both players have, the next match starts in the same room with the room's settings. */
export async function requestRematch(
  rawCode: unknown,
  rawToken: unknown,
): Promise<RoomView> {
  const now = new Date();
  const found = await seated(rawCode, rawToken, now);

  if ("error" in found) {
    return refused(found);
  }

  const changed = await askRematch(found.room, found.seat, now);

  return view(
    changed ? await reload(found.room) : found.room,
    found.seat,
    now,
    changed,
  );
}

/** Leaves the room for good: before the match is won, that loses it. */
export async function leaveRoom(
  rawCode: unknown,
  rawToken: unknown,
): Promise<void> {
  const now = new Date();
  const found = await seated(rawCode, rawToken, now);

  if ("error" in found) {
    return;
  }

  if (!(await leave(found.room, found.seat, now))) {
    return;
  }

  const room = await reload(found.room);
  const snapshot = await snapshotOf(room, now);

  await broadcast(snapshot);
  await recordMatch(room, snapshot, now);
}

/** A token that lets this seat's browser listen to its room's channel and be present on it, and nothing else. */
export async function listenToken(
  rawCode: unknown,
  rawToken: unknown,
): Promise<string | null> {
  const found = await seated(rawCode, rawToken, new Date());

  if ("error" in found) {
    return null;
  }

  const { code: roomCode } = found.room;

  return (
    await subscribeToken(
      roomChannel(roomCode),
      seatClientId(roomCode, found.seat),
    )
  ).token;
}
