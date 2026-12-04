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
