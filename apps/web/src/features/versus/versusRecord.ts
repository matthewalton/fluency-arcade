/**
 * The versus record: the row a finished versus match leaves, and an
 * account's totals, head-to-head and recent matches read back from those
 * rows. Pure, so the server and the tests share it.
 */
import { VERSUS } from "@fluency-arcade/core/config/game";
import type {
  RoomSnapshot,
  Seat,
} from "@fluency-arcade/core/features/versus/versus";
import type { VersusMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";

import type { versusMatch, versusRoom } from "../../server/schema";

export type MatchRow = typeof versusMatch.$inferInsert;
type MatchEnd = (typeof versusMatch.$inferSelect)["reason"];

/** What the record needs from a room: its id and who sat where. */
export type RoomSeats = Pick<
  typeof versusRoom.$inferSelect,
  "id" | "p1UserId" | "p1Name" | "p2UserId" | "p2Name"
>;

/**
 * The row to write for the room's current match, or null while nobody has
 * won it (a Typing race draw is written with no winner). The user ids come from the room, which took them from each
 * player's session. Calling it again for the same match gives the same
 * room and match, the row's key, so the write happens once.
 */
export function matchRowOf(
  room: RoomSeats,
  snapshot: Pick<
    RoomSnapshot,
    "winner" | "draw" | "forfeit" | "hearts" | "match" | "played" | "players"
  >,
  endedAt: Date,
): MatchRow | null {
  if ((!snapshot.winner && !snapshot.draw) || !snapshot.players.p2) {
    return null;
  }

  return {
    roomId: room.id,
    match: snapshot.match,
    // The game the match was played in, not the one PLAYER 1 may have changed the room to since.
    minigame: snapshot.played.minigame,
    p1UserId: room.p1UserId,
    p1Name: room.p1Name,
    p2UserId: room.p2UserId,
    p2Name: room.p2Name,
    winner: snapshot.winner,
    reason: snapshot.forfeit ? "left" : snapshot.draw ? "draw" : "hearts",
    p1Hearts: snapshot.hearts.p1,
    p2Hearts: snapshot.hearts.p2,
    endedAt,
  };
}

/** A recorded match as the record reads it, with each seat's account name as it is now. */
export type StoredMatch = Omit<
  Required<MatchRow>,
  "roomId" | "match" | "p1Name" | "p2Name"
> & {
  /** The seat's account's current name; null for a guest or a deleted account. */
  p1Current: string | null;
  p2Current: string | null;
};

type HeadToHead = { name: string; won: number; lost: number };

export type RecentMatch = {
  /** The rival's name; null for a guest. */
  rival: string | null;
  minigame: VersusMinigameId;
  won: boolean;
  /** A Typing race that ended level: neither won nor lost. */
  drawn: boolean;
  reason: MatchEnd;
  hearts: number;
  rivalHearts: number;
  endedAt: Date;
};

export type VersusRecord = {
  played: number;
  won: number;
  lost: number;
  drawn: number;
  /** Whole percent; null until VERSUS.recordWinRateFrom matches are played. */
  winRate: number | null;
  /** One row per rival account, most played first. */
  headToHead: HeadToHead[];
  /** Newest first. */
  recent: RecentMatch[];
  /** The account's Versus rating in the current pack (#398): every pack's matches count in the rest. */
  rating: number;
};

/**
 * One account's versus record from its matches, newest first. Matches
 * against guests count in the totals but have no head-to-head row; a match
 * the account played against itself (two tabs) doesn't count at all.
 */
export function versusRecordOf(
  matches: StoredMatch[],
  userId: string,
): Omit<VersusRecord, "rating"> {
  let won = 0;
  let drawn = 0;
  let played = 0;
  const rivals = new Map<string, HeadToHead>();
  const recent: RecentMatch[] = [];

  for (const m of matches) {
    const seat: Seat | null =
      m.p1UserId === userId ? "p1" : m.p2UserId === userId ? "p2" : null;

    if (!seat || m.p1UserId === m.p2UserId) {
      continue;
    }

    const mine = seat === "p1";
    const rivalId = mine ? m.p2UserId : m.p1UserId;
    // A deleted account's seat has no user and no name left, so it reads as a guest.
    const rivalName = mine ? m.p2Current : m.p1Current;
    const win = m.winner === seat;
    const draw = m.winner == null;

    played += 1;

    if (win) {
      won += 1;
    }

    if (draw) {
      drawn += 1;
    }

    // A draw counts in the totals only: neither player won it.
    if (rivalId && !draw) {
      const h = rivals.get(rivalId) ?? {
        name: rivalName ?? "",
        won: 0,
        lost: 0,
      };

      if (win) {
        h.won += 1;
      } else {
        h.lost += 1;
      }

      rivals.set(rivalId, h);
    }

    if (recent.length < VERSUS.recordRecent) {
      recent.push({
        rival: rivalName,
        minigame: m.minigame,
        won: win,
        drawn: draw,
        reason: m.reason,
        hearts: mine ? m.p1Hearts : m.p2Hearts,
        rivalHearts: mine ? m.p2Hearts : m.p1Hearts,
        endedAt: m.endedAt,
      });
    }
  }

  // A stable sort, so rivals played as often keep the most recent first.
  const headToHead = [...rivals.values()]
    .sort((a, b) => b.won + b.lost - (a.won + a.lost))
    .slice(0, VERSUS.recordHeadToHead);

  return {
    played,
    won,
    lost: played - won - drawn,
    drawn,
    winRate:
      played >= VERSUS.recordWinRateFrom
        ? Math.round((won / played) * 100)
        : null,
    headToHead,
    recent,
  };
}
