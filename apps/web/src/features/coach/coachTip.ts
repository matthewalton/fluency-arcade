/**
 * Stik the stats coach: which tip the coach gives, picked from stats the
 * account already keeps. Pure, so the server and the tests share it.
 */

import { COACH } from "@fluency-arcade/core/config/game";
import type { Direction, LangText } from "@fluency-arcade/core/game/types";

import { dayBefore } from "../daily/daily.ts";

const DAY_MS = 86_400_000;

/** A word Stik names, with the word note it adds as a second sentence (null if the word has none). */
type NamedWord = { itemId: string; note: string | null };

/** An account's stats in one language pack, as the hub coach reads them. */
export type HubStats = {
  /** Whether the account has played a round in this pack. */
  played: boolean;
  missedThisWeek: { itemId: string; count: number } | null;
  streak: { lastDay: string; current: number } | null;
  best: { minigameId: string; score: number } | null;
  /** The word got down most recently this week, and how many were. */
  gotDown: { itemId: string; count: number } | null;
  /** A minigame the pack can deal that the account has never played in it. */
  untried: string | null;
  weakerDirection: Direction | null;
  slow: { itemId: string; medianMs: number } | null;
};

/** One coach tip: what Stik says, with the numbers it says. */
export type CoachTip =
  | { kind: "guest" }
  | { kind: "welcome" }
  | ({ kind: "missed"; count: number } & NamedWord)
  | { kind: "streak"; days: number }
  | ({ kind: "gotDown"; count: number } & NamedWord)
  | { kind: "untried"; minigameId: string }
  | { kind: "direction"; weaker: Direction }
  | ({ kind: "slow"; seconds: number } & NamedWord)
  | { kind: "best"; minigameId: string; score: number }
  | { kind: "nudge" };

/**
 * The tips that take turns, each null when it doesn't apply, in the fixed
 * order the daily rotation steps through.
 */
function rotation(
  stats: HubStats,
  notes: ReadonlyMap<string, string>,
): (CoachTip | null)[] {
  const named = (itemId: string) => ({
    itemId,
    note: notes.get(itemId) ?? null,
  });
  const { missedThisWeek: missed, gotDown, untried, slow, best } = stats;

  return [
    missed && { kind: "missed", count: missed.count, ...named(missed.itemId) },
    gotDown && {
      kind: "gotDown",
      count: gotDown.count,
      ...named(gotDown.itemId),
    },
    untried === null ? null : { kind: "untried", minigameId: untried },
    stats.weakerDirection && {
      kind: "direction",
      weaker: stats.weakerDirection,
    },
    slow && {
      kind: "slow",
      seconds: Math.round(slow.medianMs / 1000),
      ...named(slow.itemId),
    },
    best && { kind: "best", ...best },
  ];
}

/**
 * The hub's one tip. Null stats is a guest, who keeps none (ADR 0008).
 * `notes` is the pack's word notes by item id. Streak at risk comes first,
 * since it can't wait; otherwise the tips that apply take turns, one a UTC
 * day: (day + `seed`) round-robin, so the tip holds all day and the next day
 * brings another. `seed` is a number from the account id, so two players
 * don't get the same tip on the same day.
 */
export function hubTip(
  stats: HubStats | null,
  today: string,
  notes: ReadonlyMap<string, string>,
  seed: number,
): CoachTip {
  if (!stats) {
    return { kind: "guest" };
  }

  if (!stats.played) {
    return { kind: "welcome" };
  }

  // Done yesterday, not yet today: the streak ends at midnight UTC.
  if (stats.streak && stats.streak.lastDay === dayBefore(today)) {
    return { kind: "streak", days: stats.streak.current };
  }

  const applying = rotation(stats, notes).filter((t) => t !== null);

  if (applying.length === 0) {
    return { kind: "nudge" };
  }

  const day = Date.parse(today) / DAY_MS;

  return applying[(day + seed) % applying.length] ?? { kind: "nudge" };
}

/** One key per tip and its numbers, so a new tip or number plays the arrival again. */
export const tipKey = (tip: object) => `coach:${JSON.stringify(tip)}`;

/**
 * A piece of a tip's text: interface copy, or a pack word tagged with its
 * language, in rival ink (a missed word) or with `good`, player ink (a word
 * the player has got down).
 */
export type CoachPart = string | (LangText & { good?: boolean });

/**
 * The `{word}` argument when formatting a tip's message: it formats as the
 * slot itself, which `withWord` then fills with the tagged pack word.
 */
export const WORD_SLOT = { word: "{word}" };

/** A tip's copy with its `{word}` replaced by the pack word. */
export function withWord(copy: string, word: LangText): CoachPart[] {
  const [before = "", after = ""] = copy.split("{word}");

  return [before, word, after];
}

/** A tip's text with the word note after it, as a second sentence; null adds nothing. */
export const withNote = (
  text: readonly CoachPart[],
  note: string | null,
): CoachPart[] => (note ? [...text, ` ${note}`] : [...text]);

/**
 * Whether a hub tip keeps its button beside it in the phone's strip
 * (`COACH.besideChars`). Only the copy counts, not the pack word, so the
 * choice is the same before and after the pack's words load.
 */
export const fitsBeside = (text: readonly CoachPart[]) =>
  text.reduce((n, p) => n + (typeof p === "string" ? p.length : 0), 0) <=
  COACH.besideChars;
