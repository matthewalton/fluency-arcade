/**
 * The leaderboard week: it starts on Monday 00:00 UTC, the same day boundary
 * as the daily challenge, so THIS WEEK resets for every player at once.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Monday 00:00 UTC of the week `now` is in. */
export function weekStart(now: Date): Date {
  const midnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  // getUTCDay counts from Sunday (0); days since Monday.
  const sinceMonday = (now.getUTCDay() + 6) % 7;

  return new Date(midnight - sinceMonday * DAY_MS);
}

/** Milliseconds until next Monday 00:00 UTC, when THIS WEEK starts again. */
export function msUntilNextWeek(now: Date): number {
  return weekStart(now).getTime() + 7 * DAY_MS - now.getTime();
}

/**
 * Time left in the leaderboard week, rounded down, as THIS WEEK's countdown
 * says it: days and hours from a day up, hours in the last day, minutes in
 * the last hour.
 */
export function weekLeft(
  ms: number,
): { days: number; hours: number } | { hours: number } | { minutes: number } {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return { days, hours: hours % 24 };
  }

  return hours > 0 ? { hours } : { minutes };
}
