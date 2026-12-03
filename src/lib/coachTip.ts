/**
 * Stik the stats coach: which tip the coach gives, picked from stats the
 * account already keeps. Pure, so the server and the tests share it.
 */

import { dayBefore } from "../game/daily.ts";
import type { LangText } from "../game/types.ts";

/** An account's stats in one language pack, as the hub coach reads them. */
export type HubStats = {
  /** Whether the account has played a round in this pack. */
  played: boolean;
  missedThisWeek: { itemId: string; count: number } | null;
  streak: { lastDay: string; current: number } | null;
  best: { minigameId: string; score: number } | null;
};

/** One coach tip: what Stik says, with the numbers it says. */
export type CoachTip =
  | { kind: "guest" }
  | { kind: "welcome" }
  | {
      kind: "missed";
      itemId: string;
      count: number;
      /** The word note Stik adds as a second sentence; null if the word has none. */
      note: string | null;
    }
  | { kind: "streak"; days: number }
  | { kind: "best"; minigameId: string; score: number }
  | { kind: "nudge" };

/**
 * The hub's one tip. Null stats is a guest, who keeps none (ADR 0008).
 * `notes` is the pack's word notes by item id.
 */
export function hubTip(
  stats: HubStats | null,
  today: string,
  notes: ReadonlyMap<string, string>,
): CoachTip {
  if (!stats) {
    return { kind: "guest" };
  }

  if (!stats.played) {
    return { kind: "welcome" };
  }

  if (stats.missedThisWeek) {
    const { itemId } = stats.missedThisWeek;

    return {
      kind: "missed",
      ...stats.missedThisWeek,
      note: notes.get(itemId) ?? null,
    };
  }

  // Done yesterday, not yet today: the streak ends at midnight UTC.
  if (stats.streak && stats.streak.lastDay === dayBefore(today)) {
    return { kind: "streak", days: stats.streak.current };
  }

  if (stats.best) {
    return { kind: "best", ...stats.best };
  }

  return { kind: "nudge" };
}

/** One key per tip and its numbers, so a new tip or number plays the arrival again. */
export const tipKey = (tip: object) => `coach:${JSON.stringify(tip)}`;

/**
 * A piece of a tip's text: interface copy, or a pack word tagged with its
 * language, in rival ink (a missed word) or with `good`, player ink (a word
 * the player has got down).
 */
export type CoachPart = string | (LangText & { good?: boolean });
