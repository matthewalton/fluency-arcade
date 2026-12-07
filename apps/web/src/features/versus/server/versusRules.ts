import { createHash } from "node:crypto";

import { RULES, VERSUS } from "@fluency-arcade/core/config/game";
import {
  otherSeat,
  type Seat,
} from "@fluency-arcade/core/features/versus/versus";
import {
  dealtSettings,
  type DealtWith,
  roomRound,
  type RoomSettings,
} from "@fluency-arcade/core/features/versus/versusRounds";
import type { Round } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import type { versusRoom, versusRound } from "../../../server/schema.ts";

/**
 * The versus referee's rules (ADR 0012), worked out from the room and its
 * rounds as stored: what a round deals, hearts left, and who won the match.
 * No database here: the referee reads the rows, these decide.
 */

export type Room = typeof versusRoom.$inferSelect;
export type RoundRow = typeof versusRound.$inferSelect;
type Left = Pick<Room, "p1Left" | "p2Left">;

export const sha256Hex = (text: string) =>
  createHash("sha256").update(text).digest("hex");

export const settingsOf = (room: Room): RoomSettings => ({
  minigame: room.minigame,
  direction: room.direction,
  difficulty: room.difficulty,
  raceText: room.raceText,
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

/** Rounds as the match's score reads them. */
type ScoredRound = Pick<RoundRow, "winner" | "outcome" | "minigame">;

/**
 * A Typing race match is its one race, decided at its deadline: one heart
 * each, the loser's broken; a tie, with nobody ahead, is a draw.
 */
const isRace = (rounds: readonly ScoredRound[]) =>
  rounds.at(0)?.minigame === "typing-race";

export function heartsOf(rounds: readonly ScoredRound[]): Record<Seat, number> {
  const start = isRace(rounds) ? 1 : RULES.startHearts;
  const hearts = { p1: start, p2: start };

  for (const r of rounds) {
    if (r.winner) {
      hearts[otherSeat(r.winner)] -= 1;
    }
  }

  return hearts;
}

/** Where the match stands: hearts left, and whether it ended in a draw (a Typing race tie). */
export interface MatchScore {
  hearts: Record<Seat, number>;
  drawn: boolean;
}

export const scoreOf = (rounds: readonly ScoredRound[]): MatchScore => ({
  hearts: heartsOf(rounds),
  drawn: isRace(rounds) && rounds.some((r) => r.outcome != null && !r.winner),
});

const heartsWinner = (hearts: Record<Seat, number>): Seat | null =>
  hearts.p1 <= 0 ? "p2" : hearts.p2 <= 0 ? "p1" : null;

/** Whether the match is over by play: a player out of hearts, or a draw. */
export const matchOver = (score: MatchScore): boolean =>
  score.drawn || heartsWinner(score.hearts) != null;

export const leftOf = (room: Left): Seat[] => [
  ...(room.p1Left ? ["p1" as const] : []),
  ...(room.p2Left ? ["p2" as const] : []),
];

/**
 * Whether an open round past its deadline is ended now (nobody right in
 * time; a board or a race to whoever is ahead). Never once a seat has left:
 * the match is already over, and judging the round then could hand the win
 * to the leaver.
 */
export const endsAtDeadline = (
  room: Left,
  round: Pick<RoundRow, "outcome" | "deadline">,
  now: Date,
): boolean =>
  !round.outcome && round.deadline <= now && leftOf(room).length === 0;

/** The seat that lost the match by leaving before it was over: the one who left, while the other stays. */
export function forfeitOf(room: Left, score: MatchScore): Seat | null {
  const left = leftOf(room);

  return !matchOver(score) && left.length === 1 ? left[0] : null;
}

/** Who won the match: the last player with hearts, or the one who stayed when the other left; null for a draw. */
export function winnerOf(room: Left, score: MatchScore): Seat | null {
  const forfeit = forfeitOf(room, score);

  return heartsWinner(score.hearts) ?? (forfeit ? otherSeat(forfeit) : null);
}

/**
 * Whether an expired room was stuck mid-match: PLAYER 2 had joined, nobody
 * won or drew, and neither seat left. A match that ends any of those ways
 * closes the room itself, so expiring like this means it stopped advancing.
 */
export const stuckMidMatch = (
  room: Left & Pick<Room, "p2Token">,
  rounds: readonly ScoredRound[],
): boolean =>
  room.p2Token != null &&
  leftOf(room).length === 0 &&
  !matchOver(scoreOf(rounds));

/** How late a round ended past its deadline, if later than `VERSUS.lateRoundMs`; null if on time. */
export function lateRoundMs(
  round: Pick<RoundRow, "deadline">,
  now: Date,
): number | null {
  const late = now.getTime() - round.deadline.getTime();

  return late > VERSUS.lateRoundMs ? late : null;
}

/**
 * Whether the room's presence is checked yet: only once the match's first
 * prompt has shown for `VERSUS.connectGraceMs`, so a browser still connecting
 * (a slow phone can take seconds past the countdown) isn't taken for gone,
 * and a seat that never connects is gone that long after, as one that
 * dropped (#546).
 */
export const presenceDue = (
  first: Pick<RoundRow, "startsAt"> | undefined,
  now: Date,
): boolean =>
  first != null &&
  now.getTime() - first.startsAt.getTime() >= VERSUS.connectGraceMs;
