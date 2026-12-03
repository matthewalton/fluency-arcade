import { fill, strings, UI_LANG } from "@/i18n/strings";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days between a date and today, by the player's local calendar. */
export function daysSince(d: Date): number {
  const day = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();

  return Math.max(0, Math.round((day(new Date()) - day(d)) / DAY_MS));
}

/** TODAY, or the day and short month ("26 NOV"). */
export function dateText(d: Date): string {
  if (daysSince(d) === 0) {
    return strings.dates.today;
  }

  return new Intl.DateTimeFormat(UI_LANG, { day: "numeric", month: "short" })
    .format(d)
    .toUpperCase();
}

/** Hours and minutes left in `ms`, rounded down: "5h 12m", or "12m" under an hour. */
export function timeLeftText(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 60_000));
  const h = Math.floor(total / 60);

  return h > 0
    ? fill(strings.daily.hoursMinutes, { h, m: total % 60 })
    : fill(strings.daily.minutes, { m: total });
}
