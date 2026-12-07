"use server";

import type { RoomView } from "@fluency-arcade/core/features/versus/versus";
import type { RealtimeGrant } from "@fluency-arcade/core/lib/realtime";
import { updateTag } from "next/cache";

import * as moves from "./versusMoves";
import type { TakenSeat } from "./versusSeats";

/**
 * Versus server actions (ADR 0012): the web's way to each move in
 * `versusMoves.ts`, which the mobile app reaches through its API routes. A
 * move's cache tags are expired with `updateTag`, so this browser reads its
 * own change at once.
 */

/** CREATE ROOM: the room's code and the maker's seat token; null for a guest or bad settings. */
export async function createRoom(input: unknown): Promise<TakenSeat | null> {
  return moves.createRoom(input);
}

/** JOIN: takes the empty seat, PLAYER 2. */
export async function joinRoom(
  rawCode: unknown,
): Promise<
  { ok: true; token: string } | { ok: false; error: "missing" | "full" }
> {
  return moves.joinRoom(rawCode);
}

/** One answer to round `n`. */
export async function answerRound(
  rawCode: unknown,
  rawToken: unknown,
  n: unknown,
  given: unknown,
): Promise<RoomView> {
  return moves.answerRound(rawCode, rawToken, n, given, updateTag);
}

/** A Typing race seat's words finished since word `from`, as typed. */
export async function sendRaceWords(
  rawCode: unknown,
  rawToken: unknown,
  from: unknown,
  words: unknown,
): Promise<RoomView> {
  return moves.sendRaceWords(rawCode, rawToken, from, words);
}

/** Presses REMATCH. */
export async function requestRematch(
  rawCode: unknown,
  rawToken: unknown,
): Promise<RoomView> {
  return moves.requestRematch(rawCode, rawToken);
}

/** Leaves the room for good (MENU). */
export async function leaveRoom(
  rawCode: unknown,
  rawToken: unknown,
): Promise<void> {
  await moves.leaveRoom(rawCode, rawToken, updateTag);
}

/** This seat's browser saw its match end. */
export async function sawMatchEnd(
  rawCode: unknown,
  rawToken: unknown,
): Promise<void> {
  await moves.sawMatchEnd(rawCode, rawToken, updateTag);
}

/** What lets this seat's browser listen to its room's channel. */
export async function listenToken(
  rawCode: unknown,
  rawToken: unknown,
): Promise<RealtimeGrant | null> {
  return moves.listenToken(rawCode, rawToken);
}
