import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";

import { VERSUS } from "@fluency-arcade/core/config/game";
import type { Seat } from "@fluency-arcade/core/features/versus/versus";

import { type Room, sha256Hex } from "./versusRules";

import "server-only";

/** A room's code and its seats' secret tokens (ADR 0012). */

/** A seat token as the room stores it. */
export const hashToken = sha256Hex;
export const newToken = () => randomBytes(24).toString("base64url");

/**
 * A new room code from `VERSUS.codeLetters`. Hand-written: `crypto.randomUUID`
 * can't use a short custom alphabet, and `randomInt` keeps every letter equally likely.
 */
export function randomCode(): string {
  return Array.from(
    { length: VERSUS.codeLength },
    () => VERSUS.codeLetters[randomInt(VERSUS.codeLetters.length)],
  ).join("");
}

/** Which seat this token holds in the room, if either. */
export function seatOf(room: Room, token: string): Seat | null {
  const hash = Buffer.from(hashToken(token));
  const same = (stored: string | null) =>
    stored != null &&
    stored.length === hash.length &&
    timingSafeEqual(Buffer.from(stored), hash);

  if (same(room.p1Token)) {
    return "p1";
  }

  if (same(room.p2Token)) {
    return "p2";
  }

  return null;
}
