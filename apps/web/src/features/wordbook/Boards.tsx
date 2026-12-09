import type { DueForecast } from "@fluency-arcade/core/features/wordbook/dueForecast";
import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type {
  GroupedEntry,
  WordbookBoards,
} from "@fluency-arcade/core/features/wordbook/wordbook";

import type { DueNow } from "./DuePractice";
import { FocusBoard } from "./FocusBoard";
import { ProgressBoard } from "./ProgressBoard";

import b from "./boards.module.css";

/** DUE TODAY's numbers: every DUE item, or the matches' while the search or a filter is on; null while they load. */
function dueNow(
  boards: WordbookBoards,
  forecast: DueForecast | null,
  matches: GroupedEntry[] | null,
): DueNow | null {
  if (!forecast || !boards.today) {
    return null;
  }

  const ids = matches && new Set(matches.map((m) => m.itemId));

  return {
    count: forecast.due,
    tomorrow: forecast.tomorrow,
    items: ids
      ? boards.today.due.filter((d) => ids.has(d.itemId))
      : boards.today.due,
  };
}

/**
 * FOCUS TODAY and PROGRESS over the list (round 52, option A): side by side
 * on a desktop, PROGRESS on the left as the board draws them; stacked on a
 * phone or tablet, FOCUS TODAY first, as it is first to read.
 */
export function Boards({
  counts,
  forecast,
  matches,
  boards,
}: {
  /** The list's label counts. */
  counts: Record<Label, number>;
  /** DUE now and due tomorrow, following the search and filters; null while they load. */
  forecast: DueForecast | null;
  /** The rows the search and filters match; null when neither is on. */
  matches: GroupedEntry[] | null;
  boards: WordbookBoards;
}) {
  return (
    <div className={b.band}>
      <FocusBoard
        today={boards.today}
        due={dueNow(boards, forecast, matches)}
      />
      <ProgressBoard
        counts={counts}
        tomorrow={forecast?.tomorrow ?? null}
        weeks={boards.weeks}
      />
    </div>
  );
}
