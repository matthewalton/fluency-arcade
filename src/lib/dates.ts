import type { Strings } from "../i18n/en.ts";
import { fill } from "../i18n/fill.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Whole days between a date and today, by the player's local calendar.
 * Hand-written: the platform has no calendar-day difference until Temporal
 * ships in every browser, and plain ms / DAY_MS miscounts across midnight.
 */
function daysSince(d: Date): number {
  const day = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();

  return Math.max(0, Math.round((day(new Date()) - day(d)) / DAY_MS));
}

/** A day as TODAY, YESTERDAY or "3 DAYS AGO", in the interface language `lang`. */
export const dayText = (d: Date, lang: string): string =>
  new Intl.RelativeTimeFormat(lang, { numeric: "auto" })
    .format(-daysSince(d), "day")
    .toUpperCase();

/** TODAY, or the short month and day ("NOV 26"), in the interface language `lang`. */
export function dateText(d: Date, lang: string): string {
  if (daysSince(d) === 0) {
    return dayText(d, lang);
  }

  return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" })
    .format(d)
    .toUpperCase();
}

/**
 * Time left in `ms`, rounded down: whole hours ("5h"), or minutes ("12m") under
 * an hour. Hand-written over `Intl.DurationFormat`, which is missing from
 * older Safari and from TypeScript's lib; the short forms are interface text.
 */
export function timeLeftText(ms: number, strings: Strings): string {
  const total = Math.max(0, Math.floor(ms / 60_000));
  const h = Math.floor(total / 60);

  return h > 0
    ? fill(strings.daily.hours, { h })
    : fill(strings.daily.minutes, { m: total });
}

/**
 * Time left in the leaderboard week, rounded down: days and hours ("4D 6H"),
 * hours ("6H") in the last day, minutes ("12M") in the last hour.
 */
export function weekLeftText(ms: number, strings: Strings): string {
  const s = strings.leaderboard;
  const total = Math.max(0, Math.floor(ms / 60_000));
  const h = Math.floor(total / 60);
  const d = Math.floor(h / 24);

  if (d > 0) {
    return fill(s.days, { d, h: h % 24 });
  }

  return h > 0 ? fill(s.hours, { h }) : fill(s.minutes, { m: total });
}
