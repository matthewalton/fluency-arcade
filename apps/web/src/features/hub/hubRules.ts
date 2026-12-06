/**
 * The rules behind Stik's hub tips, each read from rows the server loads from
 * the account's stats in one pack. Pure, so the tests check the thresholds.
 */

import { COACH } from "@fluency-arcade/core/config/game";
import type { Direction } from "@fluency-arcade/core/game/types";

const DAY_MS = 86_400_000;

/** An item stat (one prompt kind) and when its run of right answers reached three. */
export type StreakRow = {
  itemId: string;
  /** Right answers in a row. */
  streak: number;
  /** Wrong answers and timeouts, ever. */
  misses: number;
  /** When the third right answer of the current run was; null with a shorter run. */
  thirdRightAt: Date | null;
};

/**
 * Got it down: the once-missed word most recently answered right
 * `COACH.gotDownStreak` times in a row, the last of them this week, and how
 * many words did so this week. Null when none did.
 */
export function gotDown(
  rows: readonly StreakRow[],
  now: Date,
): { itemId: string; count: number } | null {
  const since = now.getTime() - COACH.weekDays * DAY_MS;
  const latest = new Map<string, number>();

  for (const r of rows) {
    const at = r.thirdRightAt?.getTime() ?? 0;

    if (r.streak >= COACH.gotDownStreak && r.misses > 0 && at > since) {
      latest.set(r.itemId, Math.max(at, latest.get(r.itemId) ?? 0));
    }
  }

  const first = [...latest].sort((a, b) => b[1] - a[1]).at(0);

  return first ? { itemId: first[0], count: latest.size } : null;
}

/**
 * Not tried yet: the first minigame in `dealable` (the minigames this pack
 * can deal, in the minigame list's order) with no duel in `played`.
 */
export function untried(
  dealable: readonly string[],
  played: ReadonlySet<string>,
): string | null {
  return dealable.find((id) => !played.has(id)) ?? null;
}

/** Rounds asked in one direction, and how many were answered right. */
export type DirectionTally = { rounds: number; right: number };

/**
 * Weaker direction: the direction whose right-answer rate is at least
 * `COACH.directionGap` points below the other's, once each has
 * `COACH.directionRounds` rounds. Null when neither is.
 */
export function weakerDirection(
  tally: Record<Direction, DirectionTally>,
): Direction | null {
  const { toBase: b, toTarget: t } = tally;

  if (Math.min(b.rounds, t.rounds) < COACH.directionRounds) {
    return null;
  }

  // Rates compared in whole numbers (right / rounds × 100), so a gap of exactly 15 points counts.
  const gap = (b.right * t.rounds - t.right * b.rounds) * 100;
  const needed = COACH.directionGap * b.rounds * t.rounds;

  if (gap >= needed) {
    return "toTarget";
  }

  return -gap >= needed ? "toBase" : null;
}

/** One word's right answers over the last `COACH.slowDays` days. */
export type SpeedRow = {
  itemId: string;
  rights: number;
  /** The median answer time of those right answers. */
  medianMs: number;
  /** The latest of them. */
  lastAt: Date;
};

/**
 * Slow word: of the words with `COACH.slowRights` right answers and a median
 * of `COACH.slowMs` or more, the slowest; a tie goes to the latest answered.
 */
export function slowWord(
  rows: readonly SpeedRow[],
): { itemId: string; medianMs: number } | null {
  const slowest = rows
    .filter((r) => r.rights >= COACH.slowRights && r.medianMs >= COACH.slowMs)
    .sort(
      (a, b) =>
        b.medianMs - a.medianMs || b.lastAt.getTime() - a.lastAt.getTime(),
    )
    .at(0);

  return slowest
    ? { itemId: slowest.itemId, medianMs: slowest.medianMs }
    : null;
}
