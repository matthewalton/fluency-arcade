/**
 * The Wordbook's due counts (#603): how many items are DUE now, for FOCUS
 * TODAY's header, and how many come due within the next
 * `WORDBOOK.tomorrowHours`, for PROGRESS. Worked out from the labels and
 * each item's soonest card (`cardOf`), so nothing here repeats FSRS or the
 * due rule.
 */
import { WORDBOOK } from "../../config/game.ts";
import type { LabelledItem } from "./wordbookLabels.ts";

/** Items DUE now, and items not due now that come due by this time tomorrow. */
export type DueForecast = { due: number; tomorrow: number };

const HOUR_MS = 3_600_000;

/**
 * The due counts of `items` as of `now`. An item is due tomorrow when it
 * isn't DUE and its soonest card's due time falls after `now` and within
 * the next `WORDBOOK.tomorrowHours`; a due time already past (an early FSRS
 * learning step) with the item still not DUE doesn't count.
 */
export function dueForecast(
  items: readonly Pick<LabelledItem, "label" | "nextDue">[],
  now: Date,
): DueForecast {
  const from = now.getTime();
  const to = from + WORDBOOK.tomorrowHours * HOUR_MS;
  const due = items.filter((i) => i.label.label === "due").length;
  const tomorrow = items.filter((i) => {
    const at = i.nextDue.getTime();

    return i.label.label !== "due" && at > from && at <= to;
  }).length;

  return { due, tomorrow };
}
