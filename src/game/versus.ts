/**
 * Versus: what the server tells both browsers about a room (ADR 0012). Plain
 * data and pure helpers, shared by the server and the browser.
 */
import { VERSUS } from "../config/game.ts";
import type { VersusMinigameId } from "./minigames/ids";
import type {
  Difficulty,
  Direction,
  LangText,
  Reason,
  Round,
  Side,
} from "./types";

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
  /** Seats that have answered (wrong, while the round is open). */
  answered: Seat[];
  /** Matching pairs: how many pairs each seat has locked in on the board; never which. */
  pairs: Record<Seat, number>;
  result: null | {
    /** Whose right answer arrived first; null when nobody's did. */
    winner: Seat | null;
    /** correct: someone won; wrong: both answered wrong; timeout: nobody right in time. */
    reason: Reason;
    accepted: string[];
    reveal: LangText;
    /** Matching pairs: the board's pairs, as each word tile's key then its meaning tile's. */
    pairs?: [string, string][];
  };
}

/** A seat's own pairs locked in on a Matching pairs board: its tiles' keys. Only that seat's browser gets them. */
export interface OwnPairs {
  match: number;
  /** The round (board) they were locked in on. */
  n: number;
  keys: string[];
}

export interface RoomSnapshot {
  code: string;
  packId: string;
  /** The current match plays this minigame; at game over, the rematch will. */
  minigame: VersusMinigameId;
  /** Word Strike only. */
  direction: Direction;
  difficulty: Difficulty;
  /** A RANDOM room's ticked games, which a new game is drawn from for each match; null for one fixed game. */
  random: readonly VersusMinigameId[] | null;
  /** The game and direction the rounds shown were dealt with; the room's before the first round. */
  played: { minigame: VersusMinigameId; direction: Direction };
  /** An account's name, or null for a guest. PLAYER 2 is absent until someone joins. */
  players: { p1: { name: string | null }; p2: { name: string | null } | null };
  /** Every round dealt so far, oldest first; the newest may not have started yet. */
  rounds: VersusRound[];
  hearts: Record<Seat, number>;
  /** Set once a player's last heart breaks, or the other player leaves mid-match. */
  winner: Seat | null;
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
      /** Matching pairs: this seat's locked pairs on the newest boards (the one just ended stays on screen); absent when not told. */
      own?: OwnPairs[];
    }
  | { ok: false; error: RoomError };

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
    typeof value.snapshot === "object" &&
    value.snapshot !== null &&
    "seq" in value.snapshot &&
    typeof value.snapshot.seq === "number"
  );
}

/** The request header a seat's token travels in when the browser asks for the room. */
export const SEAT_TOKEN_HEADER = "x-seat-token";

/**
 * The Ably channel a room's snapshots go out on. Local dev shares prod's Ably key, so in
 * development the channel is `versus:dev-<code>` (still inside the key's `versus:*`) and a dev
 * room never hears a prod room with the same code.
 */
export const roomChannel = (code: string, nodeEnv = process.env.NODE_ENV) =>
  nodeEnv === "development" ? `versus:dev-${code}` : `versus:${code}`;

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
 * above everything a match can count up (under 1,000 at VERSUS.maxRounds), and
 * a later snapshot always has a higher seq.
 */
export function snapshotSeq(room: {
  match: number;
  settingsChanges: number;
  joined: boolean;
  /** REMATCH presses, players left. */
  rematch: number;
  left: number;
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

  return room.match * 1_000_000 + room.settingsChanges * 1_000 + counts;
}

/**
 * A seat's locked pairs once a reply says them, by board: absent keeps what
 * it has; on the same board more pairs win, since replies to two pairs sent
 * together can arrive either way round; a board just ended stays beside the
 * next one; a later match replaces the lot.
 */
export function newerOwn(
  prev: readonly OwnPairs[],
  next: readonly OwnPairs[] | undefined,
): readonly OwnPairs[] {
  if (!next) {
    return prev;
  }

  const match = Math.max(...[...prev, ...next].map((o) => o.match));
  const merged = new Map<number, OwnPairs>();

  for (const o of [...prev, ...next]) {
    const had = merged.get(o.n);

    if (o.match === match && (!had || o.keys.length >= had.keys.length)) {
      merged.set(o.n, o);
    }
  }

  return [...merged.values()].sort((a, b) => a.n - b.n);
}
