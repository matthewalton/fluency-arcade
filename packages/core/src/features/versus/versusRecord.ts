import {
  VERSUS_MINIGAME_IDS,
  type VersusMinigameId,
} from "../../game/minigames/shared/ids.ts";

/** How a versus match ended: the loser ran out of hearts (or lost a Typing race), left before it was won, or a Typing race was a tie. */
export const MATCH_ENDS = ["hearts", "left", "draw"] as const;

type MatchEnd = (typeof MATCH_ENDS)[number];

export type HeadToHead = { name: string; won: number; lost: number };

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

/** An account's versus record, which the web reads on the server and the mobile app through its route. */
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

/*
 * The mobile app reads the versus record route's JSON with these guards
 * rather than zod, as it reads the Wordbook's: what came over the wire is
 * checked, and each match's end (a string in JSON) is a date again.
 */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

const isCount = (v: unknown): v is number => typeof v === "number";

const isFlag = (v: unknown): v is boolean => typeof v === "boolean";

const isHeadToHead = (v: unknown): v is HeadToHead =>
  isRecord(v) &&
  typeof v.name === "string" &&
  isCount(v.won) &&
  isCount(v.lost);

function matchFromJson(v: unknown): RecentMatch | null {
  if (!isRecord(v)) {
    return null;
  }

  const { rival, minigame, won, drawn, reason, hearts, rivalHearts } = v;
  const endedAt = typeof v.endedAt === "string" ? new Date(v.endedAt) : null;
  const game = VERSUS_MINIGAME_IDS.find((id) => id === minigame);
  const end = MATCH_ENDS.find((e) => e === reason);

  if (
    (rival !== null && typeof rival !== "string") ||
    !game ||
    !end ||
    !isFlag(won) ||
    !isFlag(drawn) ||
    !isCount(hearts) ||
    !isCount(rivalHearts) ||
    !endedAt ||
    Number.isNaN(endedAt.getTime())
  ) {
    return null;
  }

  return {
    rival,
    minigame: game,
    won,
    drawn,
    reason: end,
    hearts,
    rivalHearts,
    endedAt,
  };
}

/** The versus record route's answer as a record; null for anything else. */
export function versusRecordFromJson(v: unknown): VersusRecord | null {
  if (
    !isRecord(v) ||
    !isCount(v.played) ||
    !isCount(v.won) ||
    !isCount(v.lost) ||
    !isCount(v.drawn) ||
    !(v.winRate === null || isCount(v.winRate)) ||
    !isCount(v.rating) ||
    !Array.isArray(v.headToHead) ||
    !v.headToHead.every(isHeadToHead) ||
    !Array.isArray(v.recent)
  ) {
    return null;
  }

  const recent = v.recent.map(matchFromJson);

  if (!recent.every((m) => m !== null)) {
    return null;
  }

  return {
    played: v.played,
    won: v.won,
    lost: v.lost,
    drawn: v.drawn,
    winRate: v.winRate,
    headToHead: v.headToHead,
    recent,
    rating: v.rating,
  };
}
