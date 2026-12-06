/**
 * FIND OPPONENT's pairing (ADR 0012, Matchmaking): which open room a
 * searcher tries first. Pure, so the order can be tested.
 */
import { type BotId, VERSUS } from "../../config/game.ts";
import type { VersusMinigameId } from "../../game/minigames/shared/ids.ts";
import type { Difficulty } from "../../game/types.ts";
import { botSearch } from "../bot/botGame.ts";
import { type RoomChoice, sameGames } from "./versusRounds.ts";

interface OpenRoom {
  openSince: Date | null;
  minigame: VersusMinigameId;
  randomGames: readonly VersusMinigameId[] | null;
  difficulty: Difficulty;
}

/** The room plays what the searcher picked: the same game (or RANDOM's same ticked games) and difficulty. */
const sameGameAndDifficulty = (
  room: OpenRoom,
  choice: Pick<RoomChoice, "minigame" | "random" | "difficulty">,
) =>
  sameGames(room.randomGames, choice.random) &&
  (choice.random != null || room.minigame === choice.minigame) &&
  room.difficulty === choice.difficulty;

/**
 * The open rooms to try: those with the same game and difficulty as the
 * searcher's choice first, then any, each oldest first.
 */
export function searchOrder<R extends OpenRoom>(
  rooms: readonly R[],
  choice: Pick<RoomChoice, "minigame" | "random" | "difficulty">,
): R[] {
  const rank = (r: R) => (sameGameAndDifficulty(r, choice) ? 0 : 1);

  return rooms.toSorted(
    (a, b) =>
      rank(a) - rank(b) ||
      (a.openSince?.getTime() ?? 0) - (b.openSince?.getTime() ?? 0),
  );
}

/** Whether an open room's maker is still there: `unknown` skips the room without closing it. */
export type MakerPresence = "present" | "absent" | "unknown";

/** The server's side of taking a seat in an open room. */
interface SeatPorts<R, S> {
  presence: (room: R) => Promise<MakerPresence>;
  /** Closes a room whose maker has gone. */
  close: (room: R) => Promise<void>;
  /** Takes PLAYER 2's seat if it is still free; null if another searcher was first. */
  take: (room: R) => Promise<S | null>;
}

/**
 * Takes PLAYER 2's seat in the first room, in order, whose maker is present.
 * A room whose maker has gone is closed on the way; a seat another searcher
 * took first (`take` gives null) moves on to the next room. Null when none
 * could be taken.
 */
export async function seatInFirst<R, S>(
  rooms: readonly R[],
  ports: SeatPorts<R, S>,
): Promise<S | null> {
  for (const room of rooms) {
    const presence = await ports.presence(room);

    if (presence === "absent") {
      await ports.close(room);
    }

    if (presence !== "present") {
      continue;
    }

    const seat = await ports.take(room);

    if (seat != null) {
      return seat;
    }
  }

  return null;
}

/**
 * Whether an open room's maker is on its channel, from `present` (the
 * channel's client ids; null if Ably couldn't say). A room younger than
 * `VERSUS.openGraceMs` is never taken for abandoned: its maker may still be
 * connecting.
 */
export function makerPresence(
  openSince: Date,
  present: ReadonlySet<string> | null,
  makerClientId: string,
  now: Date,
): MakerPresence {
  if (present?.has(makerClientId)) {
    return "present";
  }

  return present && now.getTime() - openSince.getTime() >= VERSUS.openGraceMs
    ? "absent"
    : "unknown";
}

/**
 * Two searchers who each made an open room would wait forever, so a waiter
 * moves into an older open room (`rooms`, in search order) and its own room
 * closes; the older waiter never moves, so the two can't cross. Its own room
 * is first taken off the search (`retire`, false if a stranger already took
 * its seat), and opened again if no older seat could be taken.
 */
export async function moveToOlder<R extends { openSince: Date | null }, S>(
  mine: { openSince: Date | null },
  rooms: readonly R[],
  ports: SeatPorts<R, S> & {
    retire: () => Promise<boolean>;
    reopen: () => Promise<void>;
    closeMine: () => Promise<void>;
  },
): Promise<S | null> {
  const since = mine.openSince?.getTime();
  const older = rooms.filter(
    (r) =>
      since != null && r.openSince != null && r.openSince.getTime() < since,
  );

  if (older.length === 0 || !(await ports.retire())) {
    return null;
  }

  const seat = await seatInFirst(older, ports);

  await (seat == null ? ports.reopen() : ports.closeMine());

  return seat;
}

/** The bot PLAY A BOT offers for each searched difficulty: SAGE, not BLITZ, is the steady Hard bot. */
const OFFER_BOT = {
  easy: "pip",
  normal: "dash",
  hard: "sage",
} as const satisfies Record<Difficulty, BotId>;

/** PLAY A BOT's bot game: the searcher's game (or RANDOM's ticks) and direction, against the bot for their difficulty. */
export const botOfferHref = (
  choice: Pick<RoomChoice, "minigame" | "random" | "direction" | "difficulty">,
) =>
  `/versus/bot?${botSearch({
    bot: OFFER_BOT[choice.difficulty],
    game: choice.minigame,
    random: choice.random ? [...choice.random] : null,
    direction: choice.direction,
  })}`;
