import { timeLeft } from "@fluency-arcade/core/features/daily/daily";
import type { useTranslations } from "use-intl";

/** use-intl's translator for every message, as `useTranslations()` gives it. */
type Translator = ReturnType<typeof useTranslations<never>>;

/**
 * The time to the next daily spelled out for screen readers ("5 hours",
 * "12 minutes"), rounded as the done DAILY card shows it: the web's
 * `timeLeftLabel`.
 */
export function timeLeftLabel(ms: number, t: Translator): string {
  const left = timeLeft(ms);

  return "hours" in left
    ? t("leaderboard.hoursAria", { h: left.hours })
    : t("leaderboard.minutesAria", { m: left.minutes });
}
