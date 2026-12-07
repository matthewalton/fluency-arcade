import { timeLeft } from "@fluency-arcade/core/features/daily/daily";
import { weekLeft } from "@fluency-arcade/core/features/leaderboard/week";

import type { Translator } from "../i18n/translator.ts";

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
export function timeLeftText(ms: number, t: Translator): string {
  const left = timeLeft(ms);

  return "hours" in left
    ? t("daily.hours", { h: left.hours })
    : t("daily.minutes", { m: left.minutes });
}

/**
 * Time left in the leaderboard week, rounded down: days and hours ("4D 6H"),
 * hours ("6H") in the last day, minutes ("12M") in the last hour.
 */
export function weekLeftText(ms: number, t: Translator): string {
  const left = weekLeft(ms);

  if ("days" in left) {
    return t("leaderboard.days", { d: left.days, h: left.hours });
  }

  return "hours" in left
    ? t("leaderboard.hours", { h: left.hours })
    : t("leaderboard.minutes", { m: left.minutes });
}
