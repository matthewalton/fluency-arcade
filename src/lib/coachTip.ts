/**
 * Stik the stats coach: which tip the coach gives, picked from stats the
 * account already keeps. Pure, so the server and the tests share it.
 */

import { dayBefore } from "../game/daily.ts";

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
  | { kind: "missed"; itemId: string; count: number }
  | { kind: "streak"; days: number }
  | { kind: "best"; minigameId: string; score: number }
  | { kind: "nudge" };

/** The hub's one tip. Null stats is a guest, who keeps none (ADR 0008). */
export function hubTip(stats: HubStats | null, today: string): CoachTip {
  if (!stats) {
    return { kind: "guest" };
  }

  if (!stats.played) {
    return { kind: "welcome" };
  }

  if (stats.missedThisWeek) {
    return { kind: "missed", ...stats.missedThisWeek };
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

/** The part of sessionStorage the already-seen rule uses; null where there is none (the server). */
type TipStorage = Pick<Storage, "getItem" | "setItem">;

/** One key per tip and its numbers, so a new number plays the tip again. */
const seenKey = (tip: CoachTip) => `coach:${JSON.stringify(tip)}`;

/**
 * Whether this tab already showed this tip with these numbers. Blocked or
 * missing storage counts as not shown, so the tip plays.
 */
export function wasShown(storage: TipStorage | null, tip: CoachTip): boolean {
  try {
    return storage?.getItem(seenKey(tip)) === "1";
  } catch {
    // Storage blocked (private mode, a sandbox): the tip plays every time.
    return false;
  }
}

/** Remember for the rest of this tab's session that the tip was shown. */
export function markShown(storage: TipStorage | null, tip: CoachTip) {
  try {
    storage?.setItem(seenKey(tip), "1");
  } catch {
    // Storage blocked or full: the tip plays again next time.
  }
}
