import { HISTORY_LIMITS, RACE, VERSUS } from "@fluency-arcade/core/config/game";
import {
  matchEnded,
  roomChannel,
  type RoomView,
  seatClientId,
} from "@fluency-arcade/core/features/versus/versus";
import type { RealtimeGrant } from "@fluency-arcade/core/lib/realtime";
import { z } from "zod";

import { WORDBOOK_TAG } from "@/features/wordbook/server/wordbookPage";

import { listenGrant } from "../../../server/realtime";
import { VERSUS_TAG } from "./data/versusRecord";
import { answer } from "./versusAnswer";
import { advance } from "./versusDeal";
import { settledSnapshot } from "./versusNextGame";
import { addRaceWords } from "./versusRace";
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

import "server-only";

/**
 * What a player does in a Versus room (ADR 0012), shared by the web's server
 * actions (`versus.ts`) and the mobile app's API routes
 * (`src/app/api/versus/`), so neither has rules of its own. Clients only
 * listen on Ably; everything they do comes through here (asking for the room
 * goes through its route handler, `src/app/api/versus/[code]/route.ts`), and
 * the reply is the room as it now stands. Making a room and taking its seats
 * is in `versusSeats.ts`.
 */

/** Expires a cache tag the move changed: `updateTag` in a server action, `revalidateTag` in a route handler. */
type Expire = (tag: string) => void;

/** A race's words as the browser sends them: where they start, and each as typed. */
const raceWords = z.strictObject({
  from: z
    .int()
    .min(0)
    .max(RACE.versusWords * 2),
  words: z
    .array(z.string().min(1).max(HISTORY_LIMITS.maxGivenLength))
    .min(1)
    .max(RACE.versusWords),
});

/**
 * Makes a room with the maker's settings (CREATE ROOM). Returns its code and
 * the maker's seat token; null for a guest, or if the settings are bad or
 * leave nothing to deal.
 */
export async function createRoom(input: unknown): Promise<TakenSeat | null> {
  const parsed = roomRequest.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const player = await seatPlayer();

  if (!player) {
    return null;
  }

  const { packId, ...choice } = parsed.data;

  return makeRoom(packId, choice, player, new Date(), false);
}

/** Takes the empty seat: PLAYER 2. The first round is dealt straight away. A guest is refused as for a missing room. */
export async function joinRoom(
  rawCode: unknown,
): Promise<
  { ok: true; token: string } | { ok: false; error: "missing" | "full" }
> {
  const c = roomCode.safeParse(rawCode);
  const player = await seatPlayer();

  if (!c.success || !player) {
    return { ok: false, error: "missing" };
  }

  const now = new Date();
  const room = await findRoom(c.data, now);

  if (!room) {
    return { ok: false, error: "missing" };
  }

  const taken = await takeSeat(room, player, now, "code");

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
  expire: Expire,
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

  if (matchEnded(snapshot)) {
    await closeLater(room, now);
  }

  await broadcast(snapshot);
  await recordMatch(room, snapshot, now);

  if (matchEnded(snapshot)) {
    // The winning answer recorded the match: the Versus area's record shows it however the player goes back.
    expire(VERSUS_TAG);
  }

  return { ok: true, seat: found.seat, snapshot };
}

/**
 * A Typing race seat's words finished since word `from`, as typed, sent as
 * each word is finished. The server judges them; the reply and both
 * browsers get the race's progress.
 */
export async function sendRaceWords(
  rawCode: unknown,
  rawToken: unknown,
  from: unknown,
  words: unknown,
): Promise<RoomView> {
  const now = new Date();
  const found = await seated(rawCode, rawToken, now);

  if ("error" in found) {
    return refused(found);
  }

  const sent = raceWords.safeParse({ from, words });
  const changed =
    sent.success &&
    (await addRaceWords(
      found.room,
      found.seat,
      sent.data.from,
      sent.data.words,
      now,
    ));

  return view(found.room, found.seat, now, changed);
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
  expire: Expire,
): Promise<void> {
  const now = new Date();
  const found = await seated(rawCode, rawToken, now);

  if ("error" in found) {
    return;
  }

  // MENU, at game over or mid-match: the match's rounds are in this seat's
  // word history, so its browser drops the Wordbook it keeps.
  expire(WORDBOOK_TAG);

  if (!(await leave(found.room, found.seat, now))) {
    return;
  }

  const room = await reload(found.room);
  const snapshot = await snapshotOf(room, now);

  await broadcast(snapshot);
  await recordMatch(room, snapshot, now);
  // Also the rival's way back, and a match only the room's poll recorded (every Typing race).
  expire(VERSUS_TAG);
}

/**
 * This seat's browser saw its match end, however it ended (its own answer,
 * the rival's, a deadline): the match's rounds are in its word history, so
 * the browser drops the Wordbook its router keeps and its next visit reads
 * them.
 */
export async function sawMatchEnd(
  rawCode: unknown,
  rawToken: unknown,
  expire: Expire,
): Promise<void> {
  const found = await seated(rawCode, rawToken, new Date());

  if ("error" in found) {
    return;
  }

  expire(WORDBOOK_TAG);
}

/** What lets this seat's browser listen to its room's channel and be present on it, and nothing else. The seat token is the gate: only an account gets one (#519). */
export async function listenToken(
  rawCode: unknown,
  rawToken: unknown,
): Promise<RealtimeGrant | null> {
  const found = await seated(rawCode, rawToken, new Date());

  if ("error" in found) {
    return null;
  }

  const { code: roomCode } = found.room;

  return listenGrant(roomChannel(roomCode), seatClientId(roomCode, found.seat));
}
