/**
 * Versus: what the server tells both browsers about a room (ADR 0012). Plain
 * data and pure helpers, shared by the server and the browser.
 */
import { VERSUS } from "../../config/game.ts";
import type { VersusMinigameId } from "../../game/minigames/shared/ids.ts";
import type { RaceText } from "../../game/minigames/typing-race/raceText.ts";
import type {
  Difficulty,
  Direction,
  LangText,
  Reason,
  Round,
  Side,
} from "../../game/types.ts";
import type { RaceProgress } from "./versusRace.ts";

/** PLAYER 1 made the room; PLAYER 2 joined it. */
export type Seat = "p1" | "p2";

export const otherSeat = (seat: Seat): Seat => (seat === "p1" ? "p2" : "p1");

/** A round as the browser may see it: the accepted answers only arrive with its result. */
export interface VersusRound {
  n: number;
  /** The prompt, without `accepted` and `reveal` until the round is decided. */
  round: Omit<Round, "accepted" | "reveal">;
  fuseMs: number;
  /** Server clock, ms since the epoch. */
  startsAt: number;
  deadline: number;
  /** Seats that have answered (wrong, while the round is open). Never set on a Matching pairs board. */
  answered: Seat[];
  /** A Matching pairs board, played by both seats at once. */
  board?: BoardPlay;
  /** A Typing race, both seats typing the round's text at once. */
  race?: RacePlay;
  result: null | {
    /** Whose right answer arrived first; null when nobody's did. */
    winner: Seat | null;
    /** correct: someone won; wrong: both answered wrong; timeout: nobody right in time. */
    reason: Reason;
    accepted: string[];
    reveal: LangText;
  };
}

/** Where a shared Matching pairs board stands. */
interface BoardPlay {
  /** The tile keys of each seat's claimed pairs: a word tile's key, then its meaning's. */
  claimed: Record<Seat, string[]>;
  /** When each seat's last wrong pair stops holding it off the board, by the server's clock; null with none. */
  lockedUntil: Record<Seat, number | null>;
}

/** Where a Typing race stands. */
export interface RacePlay {
  /** Each seat's words finished, and how many of them the server judged right. */
  progress: Record<Seat, RaceProgress>;
  /** Each seat's finished words as typed, once the race is over, decided or left (for the mistyped words at game over); null before. */
  typed: Record<Seat, string[]> | null;
}

export interface RoomSnapshot {
  code: string;
  packId: string;
  /** The current match plays this minigame; at game over, the rematch will. */
  minigame: VersusMinigameId;
  /** Word Strike only. */
  direction: Direction;
  difficulty: Difficulty;
  /** Typing race only: WORDS or SENTENCES. */
  raceText: RaceText;
  /** A RANDOM room's ticked games, which a new game is drawn from for each match; null for one fixed game. */
  random: readonly VersusMinigameId[] | null;
  /** The game and direction the rounds shown were dealt with; the room's before the first round. */
  played: { minigame: VersusMinigameId; direction: Direction };
  /** The account's name, or null if blank or the account was deleted (shown as GUEST). PLAYER 2 is absent until someone joins. */
  players: { p1: { name: string | null }; p2: { name: string | null } | null };
  /** Every round dealt so far, oldest first; the newest may not have started yet. */
  rounds: VersusRound[];
  hearts: Record<Seat, number>;
  /** Set once a player's last heart breaks (a Typing race is lost), or the other player leaves mid-match. */
  winner: Seat | null;
  /** A Typing race that ended with nobody ahead: the match is over with no winner. */
  draw: boolean;
  /** The seat that lost the match by leaving or dropping before it was won, if any. */
  forfeit: Seat | null;
  /** Counts the room's matches, from 1; a rematch adds one. */
  match: number;
  /** Counts PLAYER 1's settings changes in the room; one since game over cancelled the REMATCH presses. */
  settingsChanges: number;
  /** Who has pressed REMATCH since the match ended. */
  rematch: Seat[];
  /** Who has left the room. */
  left: Seat[];
  /** An open room: FIND OPPONENT made it, and PLAYER 1 waits for a stranger. */
  open: boolean;
  /** Grows with every change, so a browser can drop a snapshot older than the one it has. */
  seq: number;
  /** The server's clock when this snapshot was made. */
  serverNow: number;
}

/**
 * What PLAYER 1 changed since the match shown was played, if anything. The
 * game and direction are told from the rounds' own, so they survive a reload;
 * a difficulty change only from `seenChanges`, the room's change count when
 * this browser first saw the match. A RANDOM room's next game is drawn, not
 * changed, so there only a counted change shows.
 */
export function sincePlayed(
  snapshot: Pick<
    RoomSnapshot,
    "minigame" | "direction" | "played" | "random" | "settingsChanges"
  >,
  seenChanges: number,
): "game" | "settings" | null {
  if (!snapshot.random && snapshot.minigame !== snapshot.played.minigame) {
    return "game";
  }

  return snapshot.direction !== snapshot.played.direction ||
    snapshot.settingsChanges !== seenChanges
    ? "settings"
    : null;
}

/** Why a room can't be opened. `left`: this seat left (or dropped out of) the room. */
export type RoomError = "missing" | "full" | "left";

/** A seat's view of a room. */
export type RoomView =
  | {
      ok: true;
      seat: Seat;
      snapshot: RoomSnapshot;
    }
  | { ok: false; error: RoomError }
  /** FIND OPPONENT paired this waiter with an older open room: their own room closed, and this seat is theirs now. */
  | { ok: false; error: "moved"; code: string; token: string };

/**
 * Whether a value from outside (the live line, a reply) is a room's snapshot:
 * the server is the only sender, so its seq is checked, not every field.
 */
export function isRoomSnapshot(value: unknown): value is RoomSnapshot {
  return (
    typeof value === "object" &&
    value !== null &&
    "seq" in value &&
    typeof value.seq === "number"
  );
}

/**
 * Whether a reply from the room's route handler is a room view: a refusal
 * with its error, or a seat with a numbered snapshot. Checks only what
 * `useVersusRoom` reads first; the rest is the server's own snapshot.
 */
export function isRoomView(value: unknown): value is RoomView {
  if (typeof value !== "object" || value === null || !("ok" in value)) {
    return false;
  }

  if (value.ok === false) {
    return "error" in value && typeof value.error === "string";
  }

  return (
    value.ok === true &&
    "seat" in value &&
    (value.seat === "p1" || value.seat === "p2") &&
    "snapshot" in value &&
    isRoomSnapshot(value.snapshot)
  );
}

/** The request header a seat's token travels in when the browser asks for the room. */
export const SEAT_TOKEN_HEADER = "x-seat-token";

/** The realtime channel a room's snapshots go out on, inside the Ably key's `versus:*`. */
export const roomChannel = (code: string) => `versus:${code}`;

/** The Ably client id a seat's browser listens and is present as. */
export const seatClientId = (code: string, seat: Seat) =>
  `${roomChannel(code)}:${seat}`;

/** Upper-cases a typed code and drops anything that can't be in one. */
export function cleanCode(raw: string): string {
  return Array.from(raw.toUpperCase())
    .filter((c) => VERSUS.codeLetters.includes(c))
    .join("")
    .slice(0, VERSUS.codeLength);
}

export const isRoomCode = (code: string) =>
  code.length === VERSUS.codeLength && cleanCode(code) === code;

/** Whose heart a round's winner broke, from this seat's side (ADR 0002); null if nobody won. */
export function loserSide(winner: Seat | null, me: Seat): Side | null {
  if (!winner) {
    return null;
  }

  return winner === me ? "rival" : "you";
}

/** Rounds each seat won. */
/**
 * Whether the room has a match to show: someone left it (`forfeit`) after a
 * first round was dealt. Leaving a room nobody joined also marks a forfeit,
 * but there is no round to open the duel with, so it stays on the waiting room.
 */
export function hasForfeitedMatch(snapshot: {
  forfeit: Seat | null;
  rounds: readonly unknown[];
}): boolean {
  return snapshot.forfeit != null && snapshot.rounds.length > 0;
}

/** Whether the match is over: someone won it, or a Typing race ended in a draw. */
export const matchEnded = (snapshot: Pick<RoomSnapshot, "winner" | "draw">) =>
  snapshot.winner != null || snapshot.draw;

export function roundsWon(snapshot: RoomSnapshot): Record<Seat, number> {
  const won = { p1: 0, p2: 0 };

  for (const r of snapshot.rounds) {
    if (r.result?.winner) {
      won[r.result.winner] += 1;
    }
  }

  return won;
}

/**
 * Whether this seat may change the room's game, difficulty and direction now:
 * only PLAYER 1, the room maker, and only while nobody has joined or once the
 * match is won with both players still in. A started rematch is no longer won,
 * so its countdown can't be changed under it.
 */
export function mayChangeSettings(room: {
  seat: Seat;
  joined: boolean;
  won: boolean;
  left: readonly Seat[];
}): boolean {
  return (
    room.seat === "p1" && room.left.length === 0 && (!room.joined || room.won)
  );
}

/**
 * The snapshot's `seq`. Each count only grows within a match, except REMATCH
 * presses, which a settings change cancels; the room's settings changes and
 * matches only ever grow. So the changes and the match count are weighted far
 * above everything a match can count up (under 10,000 at VERSUS.maxRounds,
 * a Matching pairs board counting each claim), and a later snapshot always
 * has a higher seq.
 */
export function snapshotSeq(room: {
  match: number;
  settingsChanges: number;
  joined: boolean;
  /** REMATCH presses, players left. */
  rematch: number;
  left: number;
  /** Per round: answers in (on a board, pairs claimed), and whether it is decided. */
  rounds: readonly { answered: number; decided: boolean }[];
}): number {
  const counts =
    (room.joined ? 1 : 0) +
    room.rematch +
    room.left +
    room.rounds.reduce(
      (sum, r) => sum + 1 + r.answered + (r.decided ? 1 : 0),
      0,
    );

  return room.match * 100_000_000 + room.settingsChanges * 10_000 + counts;
}
