"use server";

import { and, eq, isNull, lt } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { HISTORY_LIMITS, VERSUS } from "@/config/game";
import { roomChannel, type RoomView, seatClientId } from "@/game/versus";
import { dealDraw, settleChoice } from "@/game/versusRounds";
import { listPacks, loadPack } from "@/packs";

import { subscribeToken } from "./ably";
import { getAuth } from "./auth";
import { getDb } from "./db";
import { versusRoom } from "./schema";
import { settledSnapshot } from "./versusNextGame";
import { refused, roomCode, roomSettings, seated, view } from "./versusRequest";
import {
  advance,
  answer,
  askRematch,
  broadcast,
  checkPresence,
  closeLater,
  dealFirstRound,
  findRoom,
  hashToken,
  leave,
  newToken,
  randomCode,
  recordMatch,
  reload,
  snapshotOf,
} from "./versusRoom";

/**
 * Versus server actions (ADR 0012). Browsers only listen on Ably; everything
 * they do comes through here, and the reply is the room as it now stands.
 * A seat is held by a secret token the browser keeps for the tab; guests and
 * accounts both play. An account lends the room its name, and its id from
 * the session, so a won match goes into its versus record.
 */

const settings = roomSettings.extend({
  packId: z.string().refine((id) => listPacks().some((p) => p.id === id)),
});

/**
 * Who takes a seat, from the session only: the account's id and its name,
 * cut to fit, or nulls for a guest (and if the session can't be read).
 */
async function seatPlayer(): Promise<{
  userId: string | null;
  name: string | null;
}> {
  let session: Awaited<
    ReturnType<ReturnType<typeof getAuth>["api"]["getSession"]>
  >;

  try {
    session = await getAuth().api.getSession({ headers: await headers() });
  } catch {
    // The session can't be read: seat a guest.
    session = null;
  }

  const name = session?.user.name.trim();

  return {
    userId: session?.user.id ?? null,
    name: name ? name.slice(0, VERSUS.maxNameLength) : null,
  };
}

/**
 * Makes a room with the maker's pack, minigame (or RANDOM's ticked games, the
 * first match's game drawn from them), direction and difficulty. Returns its
 * code and the maker's seat token; null if the settings are bad or leave
 * nothing to deal.
 */
export async function createRoom(
  input: unknown,
): Promise<{ code: string; token: string } | null> {
  const parsed = settings.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const { packId, ...choice } = parsed.data;
  const pack = await loadPack(packId);
  const room = settleChoice(pack, choice, null);

  if (!room) {
    return null;
  }

  const db = getDb();
  const now = new Date();

  // Expired rooms go, rounds and all: nothing is kept after a room is done.
  await db.delete(versusRoom).where(lt(versusRoom.expiresAt, now));

  let roomCode = randomCode();

  for (let i = 0; i < 10 && (await findRoom(roomCode, now)); i++) {
    roomCode = randomCode();
  }

  const secret = newToken();
  const player = await seatPlayer();

  await db.insert(versusRoom).values({
    code: roomCode,
    packId,
    ...room,
    draw: dealDraw(pack, room),
    p1Name: player.name,
    p1UserId: player.userId,
    p1Token: hashToken(secret),
    expiresAt: new Date(now.getTime() + VERSUS.waitMs),
  });

  return { code: roomCode, token: secret };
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

  const secret = newToken();
  const player = await seatPlayer();
  const joined = (
    await getDb()
      .update(versusRoom)
      .set({
        p2Name: player.name,
        p2UserId: player.userId,
        p2Token: hashToken(secret),
        joinedAt: now,
        expiresAt: new Date(now.getTime() + VERSUS.matchMs),
      })
      .where(and(eq(versusRoom.id, room.id), isNull(versusRoom.p2Token)))
      .returning()
  ).at(0);

  if (!joined) {
    return { ok: false, error: "full" };
  }

  await dealFirstRound(joined, now);
  await broadcast(await snapshotOf(joined, now));

  return { ok: true, token: secret };
}

/**
 * The room as it stands, for the seat this token holds. Also ends a round
 * whose time is up, and lets a seat gone from Ably presence leave.
 */
export async function roomState(
  rawCode: unknown,
  rawToken: unknown,
): Promise<RoomView> {
  const now = new Date();
  const found = await seated(rawCode, rawToken, now);

  if ("error" in found) {
    return refused(found);
  }

  const before = (await snapshotOf(found.room, now)).seq;
  const room = (await checkPresence(found.room, now))
    ? await reload(found.room)
    : found.room;

  await advance(room, now);
  const settled = await settledSnapshot(room, now);
  const { snapshot } = settled;

  if (snapshot.seq !== before || settled.room !== room) {
    await broadcast(snapshot);
  }

  // Also catches a rival who just left, and retries a write that failed before.
  await recordMatch(settled.room, snapshot, now);

  return { ok: true, seat: found.seat, snapshot };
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
