import { weekLeft } from "@fluency-arcade/core/features/leaderboard/week";
import type { useTranslations } from "use-intl";

/** use-intl's translator for every message, as `useTranslations()` gives it. */
type Translator = ReturnType<typeof useTranslations<never>>;

/** A ranked row as screen readers hear it: "Rank 1: matt, 23 rounds". */
export function rowLabel(
  row: { rank: number; username: string; rounds: number },
  t: Translator,
): string {
  return t("leaderboard.rowAria", {
    rank: row.rank,
    name: row.username,
    rounds: row.rounds,
  });
}

/**
 * THIS WEEK's countdown spelled out for screen readers ("Resets in 4 days
 * 6 hours"), the web's `weekLeftLabel` with its `resetsInAria` around it.
 */
export function weekLeftLabel(ms: number, t: Translator): string {
  const left = weekLeft(ms);
  const time =
    "days" in left
      ? t("leaderboard.daysAria", { d: left.days, h: left.hours })
      : "hours" in left
        ? t("leaderboard.hoursAria", { h: left.hours })
        : t("leaderboard.minutesAria", { m: left.minutes });

  return t("leaderboard.resetsInAria", { time });
}
