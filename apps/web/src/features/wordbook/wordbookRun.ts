import type { Reason } from "@fluency-arcade/core/game/types";

/** How many outcomes from the newest match, up to the first that doesn't. */
const leading = (
  outcomes: readonly Reason[],
  match: (o: Reason) => boolean,
): number => {
  const end = outcomes.findIndex((o) => !match(o));

  return end === -1 ? outcomes.length : end;
};

/**
 * An item's run in one prompt kind: its misses (wrong or too slow) in a row
 * ending at its latest answer, from outcomes newest first. A right answer
 * resets it to 0. The Wordbook's query counts the same rule in SQL
 * (`run` in `src/server/data/wordbookTotals.ts`).
 */
export const missRun = (outcomesNewestFirst: readonly Reason[]): number =>
  leading(outcomesNewestFirst, (o) => o !== "correct");

/** Right answers in a row ending at the latest answer, from outcomes newest first. */
export const rightRun = (outcomesNewestFirst: readonly Reason[]): number =>
  leading(outcomesNewestFirst, (o) => o === "correct");
