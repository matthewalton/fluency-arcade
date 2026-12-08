/**
 * PROGRESS's weeks (#599): rolling weeks of `WORDBOOK.weekDays` days ending
 * now, as many as the account has played in (at most
 * `WORDBOOK.chartWeeks`). Worked out on read by replaying the label function
 * over the round log up to each week's end; nothing is stored.
 */
import { WORDBOOK } from "../../config/game.ts";
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import { labelItems } from "./wordbookLabels.ts";

/** One week: the items SOLID at its end, and its share of right answers (0 to 1; null with no answers). */
export type ProgressWeek = { solid: number; right: number | null };

const WEEK_MS = WORDBOOK.weekDays * 86_400_000;

/**
 * The weeks since the first round in `rows`, oldest first, this week (ending
 * at `now`) last: one only in the account's first week, none before any
 * round. Typing race answers never count.
 */
export function progressWeeks(
  rows: readonly AnswerRow[],
  now: Date,
): ProgressWeek[] {
  const counted = rows.filter((r) => r.promptKind !== "typing");

  if (counted.length === 0) {
    return [];
  }

  // A loop, not Math.min(...rows): a long round log is too many arguments.
  const first = counted.reduce(
    (low, r) => Math.min(low, r.at.getTime()),
    Infinity,
  );
  const weeks = Math.min(
    WORDBOOK.chartWeeks,
    Math.floor((now.getTime() - first) / WEEK_MS) + 1,
  );

  return Array.from({ length: weeks }, (_, i) => {
    const end = now.getTime() - (weeks - 1 - i) * WEEK_MS;
    const upToEnd = counted.filter((r) => r.at.getTime() <= end);
    const inWeek = upToEnd.filter((r) => r.at.getTime() > end - WEEK_MS);
    const right = inWeek.filter((r) => r.outcome === "correct").length;

    return {
      solid: labelItems(upToEnd, new Date(end)).filter(
        (item) => item.label.label === "solid",
      ).length,
      right: inWeek.length > 0 ? right / inWeek.length : null,
    };
  });
}
