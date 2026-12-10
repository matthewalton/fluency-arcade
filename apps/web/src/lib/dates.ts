import { timeLeft } from "@fluency-arcade/core/features/daily/daily";
import { weekLeft } from "@fluency-arcade/core/features/leaderboard/week";

import type { Translator } from "../i18n/translator.ts";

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

/** The same time left spelled out for screen readers ("5 hours", "12 minutes"). */
export function timeLeftLabel(ms: number, t: Translator): string {
  const left = timeLeft(ms);

  return "hours" in left
    ? t("leaderboard.hoursAria", { h: left.hours })
    : t("leaderboard.minutesAria", { m: left.minutes });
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

/** The same time left spelled out for screen readers ("4 days 6 hours"). */
export function weekLeftLabel(ms: number, t: Translator): string {
  const left = weekLeft(ms);

  if ("days" in left) {
    return t("leaderboard.daysAria", { d: left.days, h: left.hours });
  }

  return "hours" in left
    ? t("leaderboard.hoursAria", { h: left.hours })
    : t("leaderboard.minutesAria", { m: left.minutes });
}
