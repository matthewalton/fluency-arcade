/**
 * The daily challenge's pure rules: the day's set, the UTC day and the
 * streak. Relative imports keep it loadable by `node --test` and the server.
 */
import { DAILY_ITEMS } from "../config/game.ts";
import { seededShuffle } from "../lib/random.ts";
import type { LanguagePack, WordItem } from "../packs/types.ts";
import { promptCards, buildRound } from "./minigames/wordStrikeRounds.ts";
import type { MinigameOptions, RoundDraw } from "./types.ts";

/** The daily challenge is always Word Strike on Normal tiers, target to base. */
export const DAILY_OPTS: MinigameOptions = { direction: "toBase", difficulty: "normal" };

const DAY_MS = 24 * 60 * 60 * 1000;

/** The UTC calendar day ("2026-12-01"): the day changes at 00:00 UTC for everyone. */
export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** The UTC day before `day`. */
export function dayBefore(day: string): string {
  return utcDay(new Date(Date.parse(`${day}T00:00:00Z`) - DAY_MS));
}

/** Milliseconds until the next UTC midnight, when a new challenge starts. */
export function msUntilNextDay(now: Date): number {
  return Date.parse(`${utcDay(now)}T00:00:00Z`) + DAY_MS - now.getTime();
}

/**
 * The day's words for a pack: a seeded shuffle of its prompt cards (so a
 * prompt shared by two words is asked once), the first of each card. The same
 * for every player, in the same order.
 */
export function dailyWords(pack: LanguagePack, day: string): WordItem[] {
  return seededShuffle(promptCards(pack, DAILY_OPTS), `${pack.meta.id}:${day}`)
    .slice(0, DAILY_ITEMS)
    .map((card) => card[0]);
}

/** Deals the day's words in order, once each. */
export function dailyDraw(pack: LanguagePack, day: string): RoundDraw {
  const words = dailyWords(pack, day);
  let i = 0;
  return {
    next: () => buildRound(pack, DAILY_OPTS, words[i++ % words.length]),
    workIn: () => {
      // The set is the same for everyone, so missed items are not woven in.
    },
  };
}

/** What an account keeps per pack: its last completed UTC day and the run ending on it. */
export interface StreakRow {
  lastDay: string;
  current: number;
}

/**
 * The streak after completing `today`: unchanged on a second completion the
 * same day, one more after yesterday, otherwise starting again at 1. The
 * upsert in `src/server/history.ts` does the same in SQL.
 */
export function streakAfter(row: StreakRow | null, today: string): number {
  if (!row) return 1;
  if (row.lastDay === today) return row.current;
  return row.lastDay === dayBefore(today) ? row.current + 1 : 1;
}

/** The streak to show on `today`: still alive if completed today or yesterday, else 0. */
export function shownStreak(row: StreakRow | null, today: string): number {
  return row && (row.lastDay === today || row.lastDay === dayBefore(today)) ? row.current : 0;
}

/** Where an account stands today in one pack's daily challenge. */
export interface DailyStatus {
  /** The UTC day of the set to play. */
  day: string;
  streak: number;
  doneToday: boolean;
}
