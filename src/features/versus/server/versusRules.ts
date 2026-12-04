import { createHash } from "node:crypto";

import { RULES } from "../../../config/game.ts";
import type { Round } from "../../../game/types.ts";
import type { LanguagePack } from "../../../packs/types.ts";
import type { versusRoom, versusRound } from "../../../server/schema.ts";
import { otherSeat, type Seat } from "../versus.ts";
import {
  dealtSettings,
  type DealtWith,
  roomRound,
  type RoomSettings,
} from "../versusRounds.ts";

/**
 * The versus referee's rules (ADR 0012), worked out from the room and its
 * rounds as stored: what a round deals, hearts left, and who won the match.
 * No database here: the referee reads the rows, these decide.
 */

export type Room = typeof versusRoom.$inferSelect;
type RoundRow = typeof versusRound.$inferSelect;
type Left = Pick<Room, "p1Left" | "p2Left">;

export const sha256Hex = (text: string) =>
  createHash("sha256").update(text).digest("hex");

export const settingsOf = (room: Room): RoomSettings => ({
  minigame: room.minigame,
  direction: room.direction,
  difficulty: room.difficulty,
});

/** What a round dealt now keeps, so it is rebuilt as played after a settings change. */
export const dealtWith = (
  room: Pick<Room, "minigame" | "direction">,
): DealtWith => ({
  minigame: room.minigame,
  direction: room.direction,
});

/**
 * Round `n`'s rank. It is fixed by the room's id (which browsers never learn),
 * the match and the round, so both players see the same round and it can't be
 * worked out ahead: it orders a gap's options, seeds a Multiple choice round's
 * way round, wrong options and order, and keys a board's tiles.
 */
export const rankOf =
  (room: Room, n: number) =>
  (option: string): string =>
    sha256Hex(`${room.id}:${room.match}:${n}:${option}`);

/** Round `row.n` of the room's current match, as the server judges it. */
export const roundFor = (
  pack: LanguagePack,
  room: Room,
  row: RoundRow,
): Round =>
  roomRound(
    pack,
    dealtSettings(settingsOf(room), row),
    row.promptId,
    rankOf(room, row.n),
  );

/** The game and direction the match shown plays: its first round's, or the room's before it is dealt. */
export function playedOf(room: Room, first: RoundRow | undefined) {
  const { minigame, direction } = dealtSettings(
    settingsOf(room),
    first ?? dealtWith(room),
  );

  return { minigame, direction };
}

export function heartsOf(
  rounds: Pick<RoundRow, "winner">[],
): Record<Seat, number> {
  const hearts = { p1: RULES.startHearts, p2: RULES.startHearts };

  for (const r of rounds) {
    if (r.winner) {
      hearts[otherSeat(r.winner)] -= 1;
    }
  }

  return hearts;
}

export const heartsWinner = (hearts: Record<Seat, number>): Seat | null =>
  hearts.p1 <= 0 ? "p2" : hearts.p2 <= 0 ? "p1" : null;

export const leftOf = (room: Left): Seat[] => [
  ...(room.p1Left ? ["p1" as const] : []),
  ...(room.p2Left ? ["p2" as const] : []),
];

/** The seat that lost the match by leaving before it was won: the one who left, while the other stays. */
export function forfeitOf(
  room: Left,
  hearts: Record<Seat, number>,
): Seat | null {
  const left = leftOf(room);

  return !heartsWinner(hearts) && left.length === 1 ? left[0] : null;
}

/** Who won the match: the last player with hearts, or the one who stayed when the other left. */
export function winnerOf(
  room: Left,
  hearts: Record<Seat, number>,
): Seat | null {
  const forfeit = forfeitOf(room, hearts);

  return heartsWinner(hearts) ?? (forfeit ? otherSeat(forfeit) : null);
}
